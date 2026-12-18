import { useState, useEffect, useMemo } from "react";
import ArrearMarks from "./ArrearMarks.jsx";
import ArrearList from "./ArrearList.jsx";
import * as XLSX from "xlsx";
import { Search } from "lucide-react";
import * as api from "../api.js";
import { useMarkUpdates, updatedInternalText, updatedExternalText, ResultText } from "../components/MarkUpdates.jsx";
import AlertDialog from "../components/AlertDialog.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import { passOrFail } from "../utils.js";

// External Marks Management (Department -> BOME / BOEN)
// Flow (top to bottom, same as the hand-drawn sheet):
//   1. Institute -> its Courses -> the course's Subjects
//      Assessment Type is fixed to "External Assessment"
//      Year, Semester, Month / Year of Exam, Year of Admission
//   2. Table of the matching students:
//      Sl.No, Reg No, Student Name, Attendance, Scored Marks, Total Marks, Pass Marks, Actions
//      Total / Pass marks come from the subject's External division (Department config);
//      only Scored Marks is typed. Submit saves straight away (no approval) and locks the row.
//   3. Reg No lookup: type a student's Reg No -> name + External (Max, Pass) + Internal (Max, Pass).

const EXTERNAL_TYPE_ID = 2;
const INTERNAL_TYPE_ID = 1;

const EMPTY = {
  instId: "",
  courseId: "",
  subjectId: "",
  yearId: "",
  semId: "",
  exam: "",
};

function RegularExternalMarks({ role, username, examType, onExamType }) {
  const [institutions, setInstitutions] = useState([]);
  const [courses, setCourses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [years, setYears] = useState([]);
  const [sems, setSems] = useState([]);
  const [students, setStudents] = useState([]);

  const [form, setForm] = useState(EMPTY);
  const [touched, setTouched] = useState({});
  const [error, setError] = useState("");

  // per-row state keyed by studentId (reset whenever institute / course / subject / exam changes)
  const [rowScored, setRowScored] = useState({});
  const [rowAbsent, setRowAbsent] = useState({});
  const [rowInternal, setRowInternal] = useState({});
  const [exams, setExams] = useState([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [confirm, setConfirm] = useState(null);
  const [submitted, setSubmitted] = useState({}); // studentId -> { scoredMarks, isAbsent }
  const [internalSubmitted, setInternalSubmitted] = useState({});

  const [searchReg, setSearchReg] = useState(""); // applied only when the Search button is clicked
  const [searchText, setSearchText] = useState(""); // what is typed in the box
  const [loadedKey, setLoadedKey] = useState("");

  const setField = (key, value) => setForm((p) => ({ ...p, [key]: value }));
  const markTouched = (key) => setTouched((p) => ({ ...p, [key]: true }));

  const examDateLabel = form.exam;

  // ---------- data loading ----------
  useEffect(() => {
    api.getInstitutions(role).then(setInstitutions).catch(() => setInstitutions([]));
    api.getExamMonths().then(setExams).catch(() => setExams([]));
    api.getYears().then(setYears).catch(() => setYears([]));
    api.getExamSems().then(setSems).catch(() => setSems([]));
  }, [role]);

  // Institute -> its courses + its students
  useEffect(() => {
    setCourses([]);
    setStudents([]);
    setSubjects([]);
    setSearchReg("");
    setSearchText("");
    if (!form.instId) return;
    api.getCourses(form.instId).then(setCourses).catch(() => setCourses([]));
    api.getInstitutionStudents(form.instId).then(setStudents).catch(() => setStudents([]));
  }, [form.instId]);

  // Course -> its Active subjects
  useEffect(() => {
    if (!form.courseId) { setSubjects([]); return; }
    api
      .getSubjects(form.courseId)
      .then((list) => setSubjects(list.filter((s) => s.status !== "Inactive")))
      .catch(() => setSubjects([]));
  }, [form.courseId]);

  // Subjects offered in the chosen Year + Semester (from the Course-Subject mapping)
  const yearName = years.find((y) => String(y.id) === String(form.yearId))?.name;
  const semName = sems.find((x) => String(x.id) === String(form.semId))?.name;
  const visibleSubjects = useMemo(
    () => subjects.filter((s) => (!yearName || s.year === yearName) && (!semName || s.semester === semName)),
    [subjects, yearName, semName],
  );

  // a chosen subject that is not in the chosen Year / Semester is cleared
  useEffect(() => {
    if (form.subjectId && subjects.length > 0 && !visibleSubjects.some((s) => String(s.id) === String(form.subjectId))) {
      setField("subjectId", "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleSubjects]);

  // a new institute / course / subject / exam month starts a fresh sheet
  useEffect(() => {
    setRowScored({});
    setRowAbsent({});
    setRowInternal({});
    setNotice("");
    setError("");
  }, [form.instId, form.courseId, form.subjectId, examDateLabel]);

  // already-submitted External marks for this subject + exam month -> rows shown locked
  function refreshSubmitted() {
    setSubmitted({});
    setInternalSubmitted({});
    if (!form.subjectId || !form.exam) return;
    const toMap = (list) => {
      const map = {};
      list.forEach((r) => { map[String(r.studentId)] = { scoredMarks: r.scoredMarks, isAbsent: r.isAbsent }; });
      return map;
    };
    api.getExternalMarks({ subjectId: form.subjectId, examDate: form.exam }).then((l) => setSubmitted(toMap(l))).catch(() => setSubmitted({}));
    api.getExternalMarks({ subjectId: form.subjectId, examDate: form.exam, examTypeId: 1 }).then((l) => setInternalSubmitted(toMap(l))).catch(() => setInternalSubmitted({}));
  }
  useEffect(refreshSubmitted, [form.subjectId, form.exam]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- derived values ----------
  const activeSubject = useMemo(
    () => subjects.find((s) => String(s.id) === String(form.subjectId)),
    [subjects, form.subjectId],
  );
  const externalDivision = useMemo(
    () => activeSubject?.divisions?.find((d) => Number(d.examTypeId) === EXTERNAL_TYPE_ID),
    [activeSubject],
  );
  const internalDivision = useMemo(
    () => activeSubject?.divisions?.find((d) => Number(d.examTypeId) === INTERNAL_TYPE_ID),
    [activeSubject],
  );
  const totalMarks = externalDivision ? externalDivision.maxMarks : null;
  const passMarks = externalDivision ? externalDivision.passMarks : null;

  const formErrors = {
    instId: !form.instId && "Institute is required.",
    courseId: !form.courseId && "Course is required.",
    subjectId: !form.subjectId && "Subject is required.",
    yearId: !form.yearId && "Year is required.",
    semId: !form.semId && "Semester is required.",
    exam: !form.exam && "Month & Year of Exam is required.",
  };
  const formValid = Object.values(formErrors).every((e) => !e);
  const fieldError = (key) =>
    touched[key] && formErrors[key] ? <small style={{ color: "#b00020" }}>{formErrors[key]}</small> : null;

  // Students of this institute + course + year who have a record for this subject + exam
  // students appear only after "Upload from Master" is clicked for the CURRENT selection
  const selectionKey = JSON.stringify([form.instId, form.courseId, form.subjectId, form.yearId, form.semId, form.exam]);
  const loaded = loadedKey === selectionKey;
  const shownStudents = useMemo(
    () => students.filter((s) =>
      String(s.courseId) === String(form.courseId) && String(s.yearId) === String(form.yearId) &&
      loaded && (submitted[String(s.id)] || internalSubmitted[String(s.id)])),
    [students, form.courseId, form.yearId, submitted, internalSubmitted, loaded],
  );
  const pending = shownStudents.filter((s) => !submitted[String(s.id)]);
  const tableStudents = shownStudents.filter((s) => {
    const q = searchReg.trim().toLowerCase();
    return !q || String(s.registerNo || "").trim().toLowerCase() === q;
  });
  const updates = useMarkUpdates(
    form.subjectId && form.exam ? shownStudents.map((s) => ({ studentId: s.id, subjectId: Number(form.subjectId), examDate: form.exam })) : [],
  );
  const internalValue = (sid) => rowInternal[sid] ?? internalSubmitted[sid]?.scoredMarks ?? "";

  // ---------- submit all / Excel upload ----------
  function examPayload() {
    setError("");
    setNotice("");
    if (!formValid) {
      setTouched({ instId: true, courseId: true, subjectId: true, yearId: true, semId: true, exam: true });
      setError("Please complete the exam details first.");
      return null;
    }
    return {
      actor: username,
      instId: Number(form.instId),
      courseId: Number(form.courseId),
      subjectId: Number(form.subjectId),
      yearId: Number(form.yearId),
      semId: Number(form.semId),
      examDate: examDateLabel,
    };
  }

  async function handleSubmitAll() {
    const base = examPayload();
    if (!base) return;
    const rows = pending.map((s) => {
      const sid = String(s.id);
      return {
        studentId: s.id,
        registerNo: s.registerNo,
        scoredMarks: rowScored[sid] ?? "",
        isAbsent: !!rowAbsent[sid],
      };
    });
    const empty = rows.filter((r) => !r.isAbsent && r.scoredMarks === "");
    if (empty.length) return setError(`Enter external marks or mark Absent for: ${empty.map((r) => r.registerNo).join(", ")}`);
    setConfirm({ title: "Submit marks?", message: `Submit marks for ${rows.length} students? They cannot be changed afterwards.`, label: "Submit", onConfirm: async () => {
    setConfirm(null);
    setBusy(true);
    try {
      await api.submitAllMarks({ ...base, rows });
      setNotice(`Marks submitted for ${rows.length} students.`);
      refreshSubmitted();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
    } });
  }

  // loads students of this selection into the table: all of them, or only the one Reg No (Search)
  async function loadStudents(regNo) {
    const base = examPayload();
    if (!base) return false;
    setBusy(true);
    try {
      await api.mapFromMaster(regNo ? { ...base, regNo } : base);
      setLoadedKey(selectionKey);
      refreshSubmitted();
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  // Upload from Master -> every student of this selection
  async function uploadFromMaster() {
    if (await loadStudents()) {
      setSearchReg("");
      setSearchText("");
    }
  }

  // Search -> only the student of that Reg No
  async function searchStudent() {
    const q = searchText.trim();
    if (!q) { setError("Enter the Reg No to search."); return; }
    if (await loadStudents(q)) setSearchReg(q);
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
  const readonlyStyle = { background: "var(--soft-gray)", cursor: "not-allowed", color: "#111", fontWeight: 700 };

  // ---------- render ----------
  return (
    <section className="content-stack" style={{ width: "100%", maxWidth: "none", padding: "0 32px" }}>
      <div className="page-heading">
        <div><h2>External Marks Management</h2></div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        {/* ===== Exam details ===== */}
        <section className="data-table-card" style={{ width: "100%" }}>
          <div className="data-table-heading"><div><h3>Exam Details</h3></div></div>

          <style>{`
            .em-exam-grid { display: grid; grid-template-columns: 1.4fr 1fr 1fr 1fr; gap: 18px 24px; align-items: start; }
            @media (max-width: 1100px) { .em-exam-grid { grid-template-columns: 1fr 1fr; } }
            @media (max-width: 600px)  { .em-exam-grid { grid-template-columns: 1fr; } }
            .em-lookup-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 18px 24px; align-items: start; }
            @media (max-width: 900px) { .em-lookup-grid { grid-template-columns: 1fr; } }
            .em-pair { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; }
          `}</style>

          <div className="form-grid em-exam-grid">
            <label>
              <span>Institute *</span>
              <select
                value={form.instId}
                onBlur={() => markTouched("instId")}
                onChange={(e) => setForm((p) => ({ ...p, instId: e.target.value, courseId: "", subjectId: "" }))}
              >
                <option value="">Select institute</option>
                {[...institutions].sort((a, b) => a.name.localeCompare(b.name)).map((i) => (
                  <option key={i.id} value={i.id}>{i.name}</option>
                ))}
              </select>
              {fieldError("instId")}
            </label>

            <label>
              <span>Course *</span>
              <select
                value={form.courseId}
                disabled={!form.instId}
                onBlur={() => markTouched("courseId")}
                onChange={(e) => setForm((p) => ({ ...p, courseId: e.target.value, subjectId: "" }))}
              >
                <option value="">{form.instId ? "Select course" : "Select an institute first"}</option>
                {[...courses].sort((a, b) => a.name.localeCompare(b.name)).map((c) => (
                  <option key={c.id} value={c.id}>{(c.name || "").toUpperCase()}</option>
                ))}
              </select>
              {fieldError("courseId")}
            </label>

            <label>
              <span>Subject *</span>
              <select
                value={form.subjectId}
                disabled={!form.courseId}
                onBlur={() => markTouched("subjectId")}
                onChange={(e) => setField("subjectId", e.target.value)}
              >
                <option value="">{form.courseId ? "Select subject" : "Select a course first"}</option>
                {visibleSubjects.map((s) => (<option key={s.id} value={s.id}>{s.subject}</option>))}
              </select>
              {fieldError("subjectId")}
            </label>

            <label>
              <span>Assessment Type</span>
              <input value="External Assessment" readOnly style={readonlyStyle} />
            </label>

            <label>
              <span>Year *</span>
              <select value={form.yearId} onBlur={() => markTouched("yearId")} onChange={(e) => setField("yearId", e.target.value)}>
                <option value="">Select year</option>
                {years.map((y) => (<option key={y.id} value={y.id}>{y.name}</option>))}
              </select>
              {fieldError("yearId")}
            </label>

            <label>
              <span>Semester *</span>
              <select value={form.semId} onBlur={() => markTouched("semId")} onChange={(e) => setField("semId", e.target.value)}>
                <option value="">Select semester</option>
                {sems.map((s) => (<option key={s.id} value={s.id}>{s.name}</option>))}
              </select>
              {fieldError("semId")}
            </label>

            <label>
              <span>Month & Year of Exam *</span>
              <select value={form.exam} onBlur={() => markTouched("exam")} onChange={(e) => setField("exam", e.target.value)}>
                <option value="">{exams.length ? "Select exam" : "Add one in Exam Schedule"}</option>
                {exams.map((x) => (<option key={x.id} value={x.label}>{x.label}</option>))}
              </select>
              {fieldError("exam")}
            </label>

            <label>
              <span>Exam Type</span>
              <select value={examType} onChange={(e) => onExamType(e.target.value)}>
                <option>Regular</option>
                <option>Arrear</option>
              </select>
            </label>
          </div>

          <div className="form-grid" style={{ gridTemplateColumns: "minmax(180px, 300px) auto", justifyContent: "start", alignItems: "end", marginTop: 16 }}>
            <label><span>Reg No *</span><input value={searchText} placeholder="Enter student Reg No" onChange={(e) => { setSearchText(e.target.value); if (!e.target.value.trim()) setSearchReg(""); }} /></label>
            <button type="button" className="primary-btn" style={{ width: "auto", minHeight: 44, padding: "0 28px" }} onClick={searchStudent}><Search size={18} /> Search</button>
          </div>
        </section>

        {/* ===== Students table ===== */}
        <section className="data-table-card" style={{ width: "100%" }}>
          <div className="data-table-heading"><div><h3>Student Marks</h3></div></div>

          {!form.instId || !form.courseId || !form.subjectId || !form.yearId || !form.semId || !form.exam ? (
            <div className="table-empty" style={{ padding: "24px 8px" }}>
              <span>Select all the exam details, then click Upload from Master to see the students.</span>
            </div>
          ) : (
            <>
              <div style={{ marginBottom: 12, color: "var(--muted)", fontSize: "0.8rem" }}>
                {externalDivision
                  ? `Total Marks ${totalMarks} \u00b7 Pass Marks ${passMarks} (External, from Department config)`
                  : "This subject has no External Assessment total/pass marks configured yet."}
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 12 }}>
                {loaded ? (
                  <span className="primary-btn" style={{ cursor: "default", display: "inline-flex", alignItems: "center", gap: 10, width: "auto", fontSize: "1rem" }}>
                    Total Strength
                    <strong style={{ background: "#fff", color: "#0b3d3a", borderRadius: 6, padding: "2px 12px", fontSize: "1.2rem" }}>{tableStudents.length}</strong>
                  </span>
                ) : <span />}
                <button type="button" className="primary-btn" style={{ width: "auto" }} disabled={busy} onClick={uploadFromMaster}>Upload from Master</button>
              </div>

              {/* the student details appear only after Upload from Master is clicked for this selection */}
              {!loaded && (
                <div className="table-empty" style={{ padding: "24px 8px" }}>
                  <span>Click Upload from Master to load the students of this selection.</span>
                </div>
              )}

              {loaded && (
                <>
                  <div className="table-wrap data-table-scroll">
                    <table>
                      <thead>
                        <tr>
                          <th>Sl.No</th>
                          <th>Reg No</th>
                          <th>Student Name</th>
                          <th>Internal Scored</th><th>Internal Max</th><th>Internal Pass</th><th>Updated Internal</th><th>Internal Result</th>
                          <th>Attendance</th>
                          <th>External Marks</th>
                          <th>Total Marks</th>
                          <th>Pass Marks</th>
                          <th>Status</th><th>Updated External</th><th>Result</th>
                        </tr>
                      </thead>
                      <tbody>
                        {tableStudents.length === 0 ? (
                          <tr>
                            <td colSpan={15} className="empty-state">
                              <div className="table-empty">
                                <span>{searchReg.trim() ? `No student found with Reg No ${searchReg.trim()}.` : "No students found for this selection."}</span>
                              </div>
                            </td>
                          </tr>
                        ) : (
                          tableStudents.map((student, i) => {
                            const sid = String(student.id);
                            const locked = submitted[sid];
                            const absent = locked ? locked.isAbsent : !!rowAbsent[sid];
                            const scored = locked ? (locked.scoredMarks ?? "") : (rowScored[sid] ?? "");
                            const exceeds = scored !== "" && totalMarks != null && Number(scored) > Number(totalMarks);
                            const result = !absent && scored !== "" && !exceeds ? passOrFail(scored, passMarks) : null;
                            return (
                              <tr key={sid}>
                                <td data-label="Sl.No">{i + 1}</td>
                                <td data-label="Reg No">{student.registerNo}</td>
                                <td data-label="Student Name">{student.name}</td>
                                <td data-label="Internal Scored">{internalSubmitted[sid]?.scoredMarks ?? "-"}</td>
                                <td data-label="Internal Max">{internalDivision?.maxMarks ?? "-"}</td>
                                <td data-label="Internal Pass">{internalDivision?.passMarks ?? "-"}</td>
                                <td data-label="Updated Internal">{updatedInternalText(updates[`${sid}-${form.subjectId}`])}</td>
                                <td data-label="Internal Result"><ResultText value={updates[`${sid}-${form.subjectId}`]?.internalResult || passOrFail(internalSubmitted[sid]?.scoredMarks, internalDivision?.passMarks)} /></td>
                                <td data-label="Attendance">
                                  <div style={{ display: "inline-flex", borderRadius: 6, overflow: "hidden", opacity: locked ? 0.6 : 1 }}>
                                    <button type="button" disabled={!!locked} style={segBtn(!absent, false)}
                                      onClick={() => setRowAbsent((p) => ({ ...p, [sid]: false }))}>Present</button>
                                    <button type="button" disabled={!!locked} style={segBtn(absent, true)}
                                      onClick={() => { setRowAbsent((p) => ({ ...p, [sid]: true })); setRowScored((p) => ({ ...p, [sid]: "" })); }}>Absent</button>
                                  </div>
                                </td>
                                <td data-label="External Marks">
                                  <input
                                    type="number" step="0.01" min="0" max={totalMarks ?? undefined}
                                    value={absent ? "" : scored}
                                    placeholder={absent ? "-" : ""}
                                    disabled={absent || !!locked}
                                    onChange={(e) => setRowScored((p) => ({ ...p, [sid]: e.target.value }))}
                                    onWheel={(e) => e.currentTarget.blur()}
                                    style={{ width: 110, minHeight: 38, ...(locked ? readonlyStyle : {}) }}
                                  />
                                  {exceeds && <div style={{ color: "#b00020", fontSize: "0.72rem" }}>Cannot exceed {totalMarks}</div>}
                                  {result && <div style={{ color: result === "Pass" ? "#1e7e34" : "#b00020", fontSize: "0.72rem", fontWeight: 700 }}>{result}</div>}
                                </td>
                                <td data-label="Total Marks">{totalMarks ?? "-"}</td>
                                <td data-label="Pass Marks">{passMarks ?? "-"}</td>
                                <td data-label="Status">{locked ? "Submitted" : "Pending"}</td>
                                <td data-label="Updated External">{updatedExternalText(updates[`${sid}-${form.subjectId}`])}</td><td data-label="Result"><ResultText value={updates[`${sid}-${form.subjectId}`]?.externalResult} /></td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 16 }}>
                    <button type="button" className="primary-btn" disabled={busy || !pending.length || totalMarks == null} onClick={handleSubmitAll}>
                      {busy ? "Please wait\u2026" : "Submit All"}
                    </button>
                  </div>
                </>
              )}
            </>
          )}
        </section>

      </div>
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
export default function ExternalMarksPage(props) {
  const [mode, setMode] = useState("Regular");
  const [reg, setReg] = useState("");
  const enterArrear = (regNo) => { setReg(regNo); setMode("Arrear"); window.scrollTo({ top: 0 }); };
  return mode === "Arrear" ? (
    <section className="content-stack" style={{ width: "100%", maxWidth: "none", padding: "0 32px" }}>
      <div className="page-heading"><div><h2>External Marks Management</h2></div></div>
      <ArrearMarks key={reg} initialReg={reg} username={props.username} examType={mode} onExamType={(m) => { setReg(""); setMode(m); }} />
    </section>
  ) : (
    <RegularExternalMarks {...props} examType={mode} onExamType={setMode} />
  );
}