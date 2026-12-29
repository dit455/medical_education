import * as XLSX from "xlsx";
import { useState, useEffect, useMemo } from "react";
import { CircleCheck, Plus, X } from "lucide-react";
import * as api from "../api.js";
import { useMarkUpdates, updatedInternalText, ResultText } from "../components/MarkUpdates.jsx";
import AlertDialog from "../components/AlertDialog.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import { passOrFail, formatDate } from "../utils.js";
import MyRequestsTable from "../components/MyRequestsTable.jsx";
import ArrearEntry from "./ArrearEntry.jsx";
import StatusBadge from "../components/StatusBadge.jsx";

// Internal Marks Management (Institution -> Creator)
// Layout mirrors the paper "xerox" sheet:
//   LEFT  : Course, Subject
//   RIGHT : Assessment Type, Year, Semester, Month & Year of Exam, Year of Admission
//   BELOW : table of the course's students (Sl.No, Student, Attendance, Scored Marks,
//           Total Marks, Pass Marks, Actions). After Submit the row stays, locked with
//           Submit disabled, and the entry also appears in the My Requests table.
// Total / Pass marks come from the Department's subject config.
// Absent students are marked with the Present/Absent toggle.

const EMPTY_SCHEDULE = { courseId: "", subjectId: "", admissionYear: "", yearId: "", semId: "", examMonth: "", examYear: "" };

export default function InternalMarksPage({ institutionId, username }) {
  const [courses, setCourses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [allSubjects, setAllSubjects] = useState([]);
  const [years, setYears] = useState([]);
  const [sems, setSems] = useState([]);
  const [students, setStudents] = useState([]);

  const [schedule, setSchedule] = useState(() => {
    try {
      const raw = localStorage.getItem("ems_im_schedule_v2");
      if (raw) return { ...EMPTY_SCHEDULE, ...JSON.parse(raw) };
    } catch {}
    return EMPTY_SCHEDULE;
  });

  // Month and Year of the exam are entered separately; the saved value is "<month> <year>".
  const examDateLabel = schedule.exam || "";


  // Per-row state is keyed by `${subjectId}::${studentId}` so nothing leaks between subjects.
  const [rowScored, setRowScored] = useState({});
  const [rowAbsent, setRowAbsent] = useState({});
  const [rowState, setRowState] = useState({});
  const [optimisticLocks, setOptimisticLocks] = useState({});

  const [error, setError] = useState("");
  const [touched, setTouched] = useState({});

  const [myRequests, setMyRequests] = useState([]);
  const [exams, setExams] = useState([]);
  const [saved, setSaved] = useState({}); // studentId -> row in tbl_student_marks for this subject + exam
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [loadedKey, setLoadedKey] = useState("");
  const [masterIds, setMasterIds] = useState([]); // students of exactly this selection + students added to rewrite
  const [examType, setExamType] = useState("Regular"); // Regular | Arrear
  const [regAdd, setRegAdd] = useState(""); // Regular: Reg No typed for Add
  const [extraStudents, setExtraStudents] = useState([]); // failed / absent students added to this exam
  const [addedIds, setAddedIds] = useState([]); // rewrite students returned by Upload from Master
  const [addSlot, setAddSlot] = useState(null); // place inside Exam Details for the arrear Reg No + Add row
  const [confirm, setConfirm] = useState(null);

  function refreshSaved() {
    setSaved({});
    if (!schedule.subjectId || !examDateLabel) return;
    api
      .getExternalMarks({ subjectId: schedule.subjectId, examDate: examDateLabel, examTypeId: 1 })
      .then((l) => setSaved(Object.fromEntries(l.map((r) => [String(r.studentId), r]))))
      .catch(() => setSaved({}));
  }
  useEffect(refreshSaved, [schedule.subjectId, examDateLabel, myRequests]); // eslint-disable-line react-hooks/exhaustive-deps
  const [viewingRequest, setViewingRequest] = useState(null);
  const [editingRequest, setEditingRequest] = useState(null);

  const rowKey = (subjectId, studentId) => `${subjectId}::${studentId}`;
  const markTouched = (key) => setTouched((p) => ({ ...p, [key]: true }));

  function setScheduleField(key, value) {
    setSchedule((prev) => {
      const next = { ...prev, [key]: value };
      try { localStorage.setItem("ems_im_schedule_v2", JSON.stringify(next)); } catch {}
      return next;
    });
  }

  function refreshMyRequests() {
    api
      .getPendingChanges({ institutionId })
      .then((all) => setMyRequests(all.filter((c) => c.entityType === "internal_marks")))
      .catch(() => setMyRequests([]));
  }

  async function handleResubmitRequest(change, values) {
    try {
      // a corrected entry with marks is a Present entry
      await api.updatePendingChange(change.id, { ...change.payload, ...values, isAbsent: false }, username);
      setEditingRequest(null);
      refreshMyRequests();
    } catch (err) {
      alert(err.message || "Could not resubmit this request.");
    }
  }

  // ---------- data loading ----------
  useEffect(() => {
    api.getCourses(institutionId).then(setCourses).catch(() => setCourses([]));
    api.getInstitutionStudents(institutionId).then(setStudents).catch(() => setStudents([]));
    api.getExamMonths().then(setExams).catch(() => setExams([]));
    api.getYears().then(setYears).catch(() => setYears([]));
    api.getExamSems().then(setSems).catch(() => setSems([]));
    refreshMyRequests();
  }, [institutionId]);

  // all subjects of all courses - only used to show subject names in My Requests
  useEffect(() => {
    if (courses.length === 0) return;
    Promise.all(courses.map((c) => api.getSubjects(c.id).catch(() => []))).then((l) => setAllSubjects(l.flat()));
  }, [courses]);

  // Course -> its Active subjects fill the Subject dropdown
  useEffect(() => {
    if (!schedule.courseId) { setSubjects([]); return; }
    api
      .getSubjects(schedule.courseId)
      .then((list) => {
        const active = list.filter((s) => s.status !== "Inactive");
        setSubjects(active);
        // keep the saved subject only if it belongs to this course
        setSchedule((prev) =>
          active.some((s) => String(s.id) === String(prev.subjectId)) ? prev : { ...prev, subjectId: "" },
        );
      })
      .catch(() => setSubjects([]));
  }, [schedule.courseId]);

  // changing course or subject starts a fresh sheet
  useEffect(() => {
    setRowScored({});
    setRowAbsent({});
    setRowState({});
    setNotice("");
    setOptimisticLocks({});
    setError("");
    if (schedule.subjectId) refreshMyRequests();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schedule.courseId, schedule.subjectId, examDateLabel]);

  // ---------- derived values ----------
  const activeSubject = useMemo(
    () => subjects.find((s) => String(s.id) === String(schedule.subjectId)),
    [subjects, schedule.subjectId],
  );
  const internalDivision = useMemo(
    () => activeSubject?.divisions?.find((d) => Number(d.examTypeId) === 1),
    [activeSubject],
  );
  const totalMarks = internalDivision ? internalDivision.maxMarks : null;
  const passMarks = internalDivision ? internalDivision.passMarks : null;

  const courseNameFor = (id) => (courses.find((c) => String(c.id) === String(id))?.name || "-").toUpperCase();
  const subjectNameForAny = (id) => allSubjects.find((s) => String(s.id) === String(id))?.subject || "-";

  const scheduleErrors = {
    courseId: !schedule.courseId && "Course is required.",
    subjectId: !schedule.subjectId && "Subject is required.",
    yearId: !schedule.yearId && "Year is required.",
    semId: !schedule.semId && "Semester is required.",
    exam: !examDateLabel && "Month & Year of Exam is required.",
    admissionYear: !/^\d{4}$/.test(String(schedule.admissionYear)) && "Enter a 4-digit year, e.g. 2026.",
  };
  const scheduleValid = Object.values(scheduleErrors).every((e) => !e);
  const fieldError = (key) =>
    touched[key] && scheduleErrors[key] ? <small style={{ color: "#b00020" }}>{scheduleErrors[key]}</small> : null;

  const courseStudents = useMemo(
    () => students.filter((s) => String(s.courseId) === String(schedule.courseId)),
    [students, schedule.courseId],
  );

  // Existing (non-rejected) requests for this course + subject + semester + exam month.
  const lockedForSubject = useMemo(() => {
    const map = {};
    myRequests.forEach((c) => {
      const p = c.payload || {};
      if (
        c.status !== "Rejected" &&
        String(p.courseId) === String(schedule.courseId) &&
        String(p.subjectId) === String(schedule.subjectId) &&
        String(p.semId) === String(schedule.semId) &&
        String(p.examDate || "").trim() === examDateLabel
      ) {
        map[String(p.studentId)] = {
          status: c.status,
          scoredMarks: p.scoredMarks,
          isAbsent: !!p.isAbsent || p.result === "Absent",
        };
      }
    });
    return map;
  }, [myRequests, schedule.courseId, schedule.subjectId, schedule.semId, examDateLabel]);

  // drop an optimistic lock once the real request has loaded
  useEffect(() => {
    setOptimisticLocks((prev) => {
      const next = {};
      let changed = false;
      Object.keys(prev).forEach((k) => {
        if (lockedForSubject[k.split("::")[1]]) changed = true;
        else next[k] = prev[k];
      });
      return changed ? next : prev;
    });
  }, [lockedForSubject]);

  // Students of this course + year who are recorded for this subject + exam
  // students appear only after "Upload from Master" is clicked for the CURRENT selection
  const selectionKey = JSON.stringify([schedule.courseId, schedule.subjectId, schedule.yearId, schedule.semId, examDateLabel, schedule.admissionYear]);
  const loaded = loadedKey === selectionKey;
  const yearStudents = useMemo(
    // a student is listed because he has a record for THIS subject + exam (a student who has moved to
    // the next Year after completing two semesters, or who was added to rewrite, is still listed)
    () => courseStudents.filter((s) => loaded && masterIds.includes(String(s.id))),
    [courseStudents, masterIds, loaded],
  );

  // Subjects offered in the chosen Year + Semester (from the Course-Subject mapping).
  const yearName = years.find((y) => String(y.id) === String(schedule.yearId))?.name;
  const semName = sems.find((x) => String(x.id) === String(schedule.semId))?.name;
  const visibleSubjects = useMemo(
    () => subjects.filter((s) => (!yearName || s.year === yearName) && (!semName || s.semester === semName)),
    [subjects, yearName, semName],
  );

  // a saved subject that is not in the chosen Year / Semester is cleared
  useEffect(() => {
    if (
      schedule.subjectId && subjects.length > 0 &&
      !visibleSubjects.some((s) => String(s.id) === String(schedule.subjectId))
    ) {
      setScheduleField("subjectId", "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleSubjects]);

  // Every student stays in the table; a submitted one is shown locked (Submit disabled).
  const shownStudents = useMemo(
    () => [...yearStudents, ...extraStudents.filter((x) => !yearStudents.some((y) => String(y.id) === String(x.id)))],
    [yearStudents, extraStudents],
  );

  // Students added by Reg No are writing again, so they get an empty Internal Marks field
  const rewriteIds = new Set([...(loaded ? addedIds : []), ...extraStudents.map((x) => String(x.id))]);

  // a student is locked once requested, or once marks are already saved
  function lockFor(sid) {
    if (rewriteIds.has(sid)) {
      // old marks do not lock a rewrite; only a request already sent for the rewrite does
      const c = myRequests.find((r) => {
        const p = r.payload || {};
        return r.status !== "Rejected" && p.isRewrite && String(p.studentId) === sid &&
          String(p.subjectId) === String(schedule.subjectId) && String(p.semId) === String(schedule.semId) &&
          String(p.examDate || "").trim() === examDateLabel;
      });
      return c ? { status: c.status, scoredMarks: c.payload.scoredMarks, isAbsent: !!c.payload.isAbsent } : null;
    }
    const requested = lockedForSubject[sid] || optimisticLocks[rowKey(schedule.subjectId, sid)];
    if (requested) return requested;
    const m = saved[sid];
    return m && m.scoredMarks != null ? { status: "Saved", scoredMarks: m.scoredMarks, isAbsent: false } : null;
  }
  const pending = shownStudents.filter((st) => !lockFor(String(st.id)));
  const updates = useMarkUpdates(
    schedule.subjectId && examDateLabel ? shownStudents.map((st) => ({ studentId: st.id, subjectId: Number(schedule.subjectId), examDate: examDateLabel })) : [],
  );

  function examReady() {
    setError("");
    setNotice("");
    if (scheduleValid) return true;
    setTouched({ courseId: true, subjectId: true, yearId: true, semId: true, exam: true, admissionYear: true });
    setError("Please complete the exam details first.");
    return false;
  }

  async function handleSubmitAll() {
    if (!examReady()) return;
    if (totalMarks == null) return setError("No marks configured by the Department.");
    const bad = pending.filter((st) => {
      const key = rowKey(schedule.subjectId, String(st.id));
      const v = rowScored[key] ?? "";
      return !rowAbsent[key] && (v === "" || Number(v) < 0 || Number(v) > Number(totalMarks));
    });
    if (bad.length) return setError(`Enter valid marks (0 to ${totalMarks}) or mark Absent for: ${bad.map((st) => st.registerNo).join(", ")}`);
    setConfirm({ title: "Submit marks?", message: `Submit marks of ${pending.length} students for approval?`, label: "Submit", onConfirm: async () => {
    setConfirm(null);
    setBusy(true);
    let done = 0;
    try {
      for (const student of pending) {
        const key = rowKey(schedule.subjectId, String(student.id));
        const absent = !!rowAbsent[key];
        const scored = absent ? null : Number(rowScored[key]);
        await api.submitPendingChange({
          entityType: "internal_marks",
          action: "create",
          entityId: null,
          institutionId,
          actor: username,
          payload: {
            courseId: Number(schedule.courseId),
            subjectId: Number(schedule.subjectId),
            admissionYear: String(student.admissionYear || "").slice(0, 4),
            yearId: Number(schedule.yearId),
            semId: Number(schedule.semId),
            examCatId: null,
            examSessionId: null,
            examDate: examDateLabel,
            studentId: Number(student.id),
            scoredMarks: scored,
            totalMarks: Number(totalMarks),
            passMarks: passMarks != null ? Number(passMarks) : null,
            result: absent ? "Absent" : passOrFail(scored, passMarks),
            isAbsent: absent,
            ...(rewriteIds.has(String(student.id)) ? { isRewrite: true } : {}),
          },
        });
        done += 1;
      }
      setNotice(`${done} students sent for approval.`);
    } catch (err) {
      setError(`${done} submitted, then stopped: ${err.message}`);
    } finally {
      setBusy(false);
      refreshMyRequests();
    }
    } });
  }

  // Upload from Master -> every student of this selection
  async function uploadFromMaster() {
    if (!examReady()) return;
    setBusy(true);
    try {
      const res = await api.mapFromMaster({
        actor: username,
        instId: Number(institutionId),
        courseId: Number(schedule.courseId),
        subjectId: Number(schedule.subjectId),
        yearId: Number(schedule.yearId),
        semId: Number(schedule.semId),
        examDate: examDateLabel,
        admissionYear: String(schedule.admissionYear),
      });
      setMasterIds([...(res.studentIds || []), ...(res.addedIds || [])].map(String));
      setAddedIds((res.addedIds || []).map(String));
      setLoadedKey(selectionKey);
      refreshSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  // the added students belong to one subject + exam, so they are cleared when the selection changes
  useEffect(() => { setExtraStudents([]); setAddedIds([]); setRegAdd(""); }, [selectionKey]);

  // Regular: a student who failed / was absent can be added to rewrite this exam
  async function addFailedStudent() {
    const reg = regAdd.trim();
    if (!examReady()) return;
    if (!reg) return setError("Enter the Reg No.");
    if (shownStudents.some((x) => rewriteIds.has(String(x.id)) && String(x.registerNo).toLowerCase() === reg.toLowerCase())) return setError("This student is already in the table.");
    setBusy(true);
    try {
      const st = await api.getArrearStudent({
        regNo: reg, instId: institutionId, courseId: schedule.courseId,
        subjectId: schedule.subjectId, admissionYear: schedule.admissionYear,
      });
      await api.addExamStudent({
        actor: username, studentId: st.studentId, courseId: Number(schedule.courseId),
        subjectId: Number(schedule.subjectId), examDate: examDateLabel,
      });
      setExtraStudents((p) => [...p, { id: st.studentId, registerNo: st.regNo, name: st.name, yearId: schedule.yearId, admissionYear: schedule.admissionYear }]);
      setRegAdd("");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const segBtn = (active, danger) => ({
    padding: "6px 12px",
    border: "1px solid var(--line)",
    cursor: "pointer",
    fontWeight: 700,
    fontSize: "0.8rem",
    background: active ? (danger ? "#b00020" : "#1e7e34") : "#fff",
    color: active ? "#fff" : "var(--muted)",
  });

  // ---------- render ----------
  return (
    <section className="content-stack" style={{ width: "100%", maxWidth: "none", padding: "0 32px" }}>
      <div className="page-heading">
        <div><h2>Internal Marks Management</h2></div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        {/* ===== Exam details (one grid, so every field is aligned and styled the same) ===== */}
        <section className="data-table-card" style={{ width: "100%" }}>
          <div className="data-table-heading"><div><h3>Exam Details</h3></div></div>

          <style>{`
            .im-exam-grid { display: grid; grid-template-columns: 1.4fr 1fr 1fr 1fr; gap: 18px 24px; align-items: start; }
            @media (max-width: 1100px) { .im-exam-grid { grid-template-columns: 1fr 1fr; } }
            @media (max-width: 600px)  { .im-exam-grid { grid-template-columns: 1fr; } }
          `}</style>

          <div className="form-grid im-exam-grid">
            {/* row 1 */}
            <label>
              <span>Course *</span>
              <select
                value={schedule.courseId}
                onBlur={() => markTouched("courseId")}
                onChange={(e) => setSchedule((p) => {
                  const next = { ...p, courseId: e.target.value, subjectId: "" };
                  try { localStorage.setItem("ems_im_schedule_v2", JSON.stringify(next)); } catch {}
                  return next;
                })}
              >
                <option value="">Select course</option>
                {[...courses].sort((a, b) => a.name.localeCompare(b.name)).map((c) => (
                  <option key={c.id} value={c.id}>{(c.name || "").toUpperCase()}</option>
                ))}
              </select>
              {fieldError("courseId")}
            </label>

            <label>
              <span>Subject *</span>
              <select
                value={schedule.subjectId}
                disabled={!schedule.courseId}
                onBlur={() => markTouched("subjectId")}
                onChange={(e) => setScheduleField("subjectId", e.target.value)}
              >
                <option value="">{schedule.courseId ? "Select subject" : "Select a course first"}</option>
                {visibleSubjects.map((s) => (<option key={s.id} value={s.id}>{s.subject}</option>))}
              </select>
              {fieldError("subjectId")}
            </label>

            <label>
              <span>Assessment Type</span>
              <input value="Internal Assessment" readOnly style={{ background: "var(--soft-gray)", cursor: "not-allowed" }} />
            </label>

            <label>
              <span>Year *</span>
              <select value={schedule.yearId} onBlur={() => markTouched("yearId")} onChange={(e) => setScheduleField("yearId", e.target.value)}>
                <option value="">Select year</option>
                {years.map((y) => (<option key={y.id} value={y.id}>{y.name}</option>))}
              </select>
              {fieldError("yearId")}
            </label>

            <label>
              <span>Semester *</span>
              <select value={schedule.semId} onBlur={() => markTouched("semId")} onChange={(e) => setScheduleField("semId", e.target.value)}>
                <option value="">Select semester</option>
                {sems.map((s) => (<option key={s.id} value={s.id}>{s.name}</option>))}
              </select>
              {fieldError("semId")}
            </label>

            <label>
              <span>Month & Year of Exam *</span>
              <select value={examDateLabel} onBlur={() => markTouched("exam")} onChange={(e) => setScheduleField("exam", e.target.value)}>
                <option value="">Select exam</option>
                {exams.map((x) => (<option key={x.id} value={x.label}>{x.label}</option>))}
              </select>
              {fieldError("exam")}
            </label>

            <label>
              <span>Year of Admission *</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                placeholder="e.g. 2026"
                value={schedule.admissionYear}
                onBlur={() => markTouched("admissionYear")}
                onChange={(e) => setScheduleField("admissionYear", e.target.value.replace(/\D/g, ""))}
              />
              {fieldError("admissionYear")}
            </label>

            <label>
              <span>Exam Type</span>
              <select value={examType} onChange={(e) => setExamType(e.target.value)}>
                <option>Regular</option>
                <option>Arrear</option>
              </select>
            </label>
          </div>

          {/* Arrear: the Reg No + Search row is drawn here by ArrearEntry */}
          {examType === "Regular" && (
            <div className="form-grid" style={{ gridTemplateColumns: "minmax(180px, 300px) auto", justifyContent: "start", alignItems: "end", marginTop: 16 }}>
              <label>
                <span>Reg No *</span>
                <input value={regAdd} placeholder="Enter failed / absent student Reg No" onChange={(e) => setRegAdd(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addFailedStudent()} />
              </label>
              <button type="button" className="primary-btn" style={{ width: "auto", minHeight: 44, padding: "0 28px" }} disabled={busy} onClick={addFailedStudent}>
                <Plus size={18} /> Add
              </button>
            </div>
          )}
          <div ref={setAddSlot} />
        </section>

        {examType === "Regular" && (
          <>
        {/* ===== Students table ===== */}
        <section className="data-table-card" style={{ width: "100%" }}>
          <div className="data-table-heading"><div><h3>Student Marks</h3></div></div>

          {!schedule.courseId || !schedule.subjectId || !schedule.yearId || !schedule.semId || !examDateLabel || !/^\d{4}$/.test(String(schedule.admissionYear)) ? (
            <div className="table-empty" style={{ padding: "24px 8px" }}>
              <span>Select all the exam details to see the students.</span>
            </div>
          ) : (
            <>
              <div style={{ marginBottom: 12, color: "var(--muted)", fontSize: "0.8rem" }}>
                {internalDivision
                  ? `Total Marks ${totalMarks} \u00b7 Pass Marks ${passMarks} (from Department config)`
                  : "This subject has no Internal Assessment total/pass marks configured by the Department yet."}
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 12 }}>
                <span className="primary-btn" style={{ cursor: "default", display: "inline-flex", alignItems: "center", gap: 10, width: "auto", fontSize: "1rem" }}>
                  Total Strength
                  <strong style={{ background: "#fff", color: "#0b3d3a", borderRadius: 6, padding: "2px 12px", fontSize: "1.2rem" }}>{shownStudents.length}</strong>
                </span>
                <button type="button" className="primary-btn" style={{ width: "auto" }} disabled={busy} onClick={uploadFromMaster}>Upload from Master</button>
              </div>

              <div className="table-wrap data-table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Sl.No</th>
                      <th>Reg No</th>
                      <th>Student Name</th>
                      <th>Attendance</th>
                      <th>Internal Marks</th>
                      <th>Total Marks</th>
                      <th>Pass Marks</th>
                      <th>Status</th><th>Updated Internal</th><th>Result</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shownStudents.length === 0 ? (
                      <tr>
                        <td colSpan={10} className="empty-state">
                          <div className="table-empty">
                            <span>
                              {yearStudents.length > 0
                                ? "No students to show."
                                : "No students loaded. Click Upload from Master."}
                            </span>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      shownStudents.map((student, i) => {
                        const sid = String(student.id);
                        const key = rowKey(schedule.subjectId, sid);
                        const locked = lockFor(sid);
                        const absent = locked ? locked.isAbsent : !!rowAbsent[key];
                        const scored = locked ? (locked.scoredMarks ?? "") : (rowScored[key] ?? "");
                        const exceeds = scored !== "" && totalMarks != null && Number(scored) > Number(totalMarks);
                        const rowResult = !absent && scored !== "" && !exceeds ? passOrFail(scored, passMarks) : null;
                        const st = rowState[key];
                        return (
                          <tr key={sid}>
                            <td data-label="Sl.No">{i + 1}</td>
                            <td data-label="Reg No">{student.registerNo}</td>
                            <td data-label="Student Name">{student.name}</td>
                            <td data-label="Attendance">
                              <div style={{ display: "inline-flex", borderRadius: 6, overflow: "hidden", opacity: locked ? 0.6 : 1 }}>
                                <button type="button" disabled={!!locked} style={segBtn(!absent, false)}
                                  onClick={() => setRowAbsent((p) => ({ ...p, [key]: false }))}>Present</button>
                                <button type="button" disabled={!!locked} style={segBtn(absent, true)}
                                  onClick={() => { setRowAbsent((p) => ({ ...p, [key]: true })); setRowScored((p) => ({ ...p, [key]: "" })); }}>Absent</button>
                              </div>
                            </td>
                            <td data-label="Scored Marks">
                              <input
                                type="number" step="0.01" min="0" max={totalMarks ?? undefined}
                                value={absent ? "" : scored}
                                placeholder={absent ? "-" : ""}
                                disabled={absent || !!locked}
                                onChange={(e) => setRowScored((p) => ({ ...p, [key]: e.target.value }))}
                                onWheel={(e) => e.currentTarget.blur()}
                                style={{ width: 110, minHeight: 38, ...(locked ? { background: "var(--soft-gray)", cursor: "not-allowed" } : {}) }}
                              />
                              {exceeds && <div style={{ color: "#b00020", fontSize: "0.72rem" }}>Cannot exceed {totalMarks}</div>}
                              {rowResult && <div style={{ color: rowResult === "Pass" ? "#1e7e34" : "#b00020", fontSize: "0.72rem", fontWeight: 700 }}>{rowResult}</div>}
                            </td>
                            <td data-label="Total Marks">{totalMarks ?? "-"}</td>
                            <td data-label="Pass Marks">{passMarks ?? "-"}</td>
                            <td data-label="Status">{lockFor(String(student.id))?.status || "Not submitted"}</td>
                            {/* a rewrite student starts fresh: old marks / result are hidden until the new marks are approved */}
                            <td data-label="Updated Internal">{rewriteIds.has(sid) && locked?.status !== "Approved" ? "-" : updatedInternalText(updates[`${sid}-${schedule.subjectId}`])}</td>
                            {/* Result follows the mark typed / submitted; after approval the latest saved result is used */}
                            <td data-label="Result"><ResultText value={
                              (locked && (!rewriteIds.has(sid) || locked.status === "Approved") && updates[`${sid}-${schedule.subjectId}`]?.internalResult)
                              || (absent ? "Fail" : rowResult)
                            } /></td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 16 }}>
                <button type="button" className="primary-btn" style={{ width: "auto" }} disabled={busy || !pending.length} onClick={handleSubmitAll}>
                  {busy ? "Please wait\u2026" : "Submit All"}
                </button>
              </div>
            </>
          )}
        </section>
          </>
        )}
        {examType === "Arrear" && (
          <ArrearEntry
            instId={institutionId}
            courseId={schedule.courseId}
            subjectId={schedule.subjectId}
            admissionYear={schedule.admissionYear}
            ready={scheduleValid}
            onNotReady={examReady}
            addSlot={addSlot}
          />
        )}
      </div>

      {/* ===== My Requests ===== */}
      {examType === "Regular" && (
        <MyRequestsTable
          changes={myRequests}
          students={students}
          courseNameFor={courseNameFor}
          subjectNameFor={subjectNameForAny}
          onView={setViewingRequest}
          onEdit={setEditingRequest}
          onDelete={async (change) => {
            try {
              await api.deletePendingChange(change.id);
              refreshMyRequests();
            } catch (err) {
              alert(err.message || "Could not delete this request.");
            }
          }}
        />
      )}

      {viewingRequest && (
        <div className="modal-backdrop" role="presentation">
          <section className="modal" role="dialog" aria-modal="true" aria-label="Request Details">
            <div className="modal-heading">
              <div>
                <p className="eyebrow">view</p>
                <h3>Marks Request</h3>
              </div>
              <button className="icon-btn" onClick={() => setViewingRequest(null)} aria-label="Close"><X size={24} /></button>
            </div>
            <div className="preview-section-stack">
              <section className="preview-section">
                <dl>
                  <div><dt>Attendance</dt><dd>{viewingRequest.payload.isAbsent || viewingRequest.payload.result === "Absent" ? "Absent" : "Present"}</dd></div>
                  <div><dt>Scored Marks</dt><dd>{viewingRequest.payload.scoredMarks ?? "-"}</dd></div>
                  <div><dt>Total Marks</dt><dd>{viewingRequest.payload.totalMarks}</dd></div>
                  <div><dt>Pass Marks</dt><dd>{viewingRequest.payload.passMarks ?? "-"}</dd></div>
                  <div><dt>Exam Month &amp; Year</dt><dd>{formatDate(viewingRequest.payload.examDate)}</dd></div>
                  <div><dt>Status</dt><dd><StatusBadge status={viewingRequest.status} /></dd></div>
                  {viewingRequest.reviewNote && <div><dt>Note</dt><dd>{viewingRequest.reviewNote}</dd></div>}
                </dl>
              </section>
            </div>
            <div className="modal-actions">
              <button className="primary-btn" onClick={() => setViewingRequest(null)}>Close</button>
            </div>
          </section>
        </div>
      )}

      {editingRequest && (
        <ResubmitMarksModal
          change={editingRequest}
          onClose={() => setEditingRequest(null)}
          onSave={(values) => handleResubmitRequest(editingRequest, values)}
        />
      )}
      {confirm && (
        <ConfirmDialog title={confirm.title} message={confirm.message} confirmLabel={confirm.label}
          confirmClass={confirm.label === "Revert" ? "primary-btn danger-btn" : "primary-btn"}
          onConfirm={confirm.onConfirm} onCancel={() => setConfirm(null)} />
      )}
      {notice && <AlertDialog title="Done" message={notice} onClose={() => setNotice("")} />}
      {error && <AlertDialog message={error} onClose={() => setError("")} />}
    </section>
  );
}

// ResubmitMarksModal - unchanged from the current file
function ResubmitMarksModal({ change, onClose, onSave }) {
  const configuredTotal = change.payload.totalMarks;
  const passMarks = change.payload.passMarks;

  const [scoredMarks, setScoredMarks] = useState(
    change.payload.scoredMarks != null ? String(change.payload.scoredMarks) : "",
  );
  const [examDate] = useState(change.payload.examDate || "");

  const scoredNum = scoredMarks === "" ? null : Number(scoredMarks);
  const totalNum = configuredTotal == null ? null : Number(configuredTotal);
  const exceeds = scoredNum != null && totalNum != null && scoredNum > totalNum;
  const negative = scoredNum != null && scoredNum < 0;
  const result = scoredNum != null && !exceeds && !negative ? passOrFail(scoredNum, passMarks) : null;
  const canSave = scoredMarks !== "" && !exceeds && !negative;

  function handleSave() {
    if (!canSave) return;
    onSave({
      scoredMarks: scoredNum,
      totalMarks: totalNum,
      passMarks: passMarks != null ? Number(passMarks) : null,
      result,
      examDate,
    });
  }

  return (
    <div className="modal-backdrop" role="presentation">
      <section className="modal" role="dialog" aria-modal="true" aria-label="Correct and Resubmit">
        <div className="modal-heading">
          <div>
            <p className="eyebrow">edit</p>
            <h3>Correct and Resubmit</h3>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={24} /></button>
        </div>

        <div className="form-grid">
          <label>
            <span>Scored Marks</span>
            <input type="number" min="0" max={totalNum ?? undefined} value={scoredMarks} onChange={(e) => setScoredMarks(e.target.value)} />
            {exceeds && <small style={{ color: "#b00020" }}>Scored Marks cannot exceed Total Marks ({totalNum}).</small>}
            {negative && <small style={{ color: "#b00020" }}>Scored Marks cannot be negative.</small>}
          </label>

          <label>
            <span>Total Marks</span>
            <input type="number" value={totalNum ?? ""} readOnly disabled />
          </label>

          <label>
            <span>Pass Marks</span>
            <input value={passMarks ?? "—"} readOnly disabled />
          </label>

          <label>
            <span>Status</span>
            <input value={change.status} readOnly disabled />
          </label>

          {change.reviewNote && (
            <label>
              <span>Review Note</span>
              <input value={change.reviewNote} readOnly disabled />
            </label>
          )}
        </div>

        <div className="modal-actions">
          <button className="secondary-btn" onClick={onClose}>Cancel</button>
          <button className="primary-btn" onClick={handleSave} disabled={!canSave}>
            <CircleCheck size={24} />
            Save
          </button>
        </div>
      </section>
    </div>
  );
}