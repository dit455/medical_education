import { useState, useEffect, useMemo } from "react";
import * as api from "../api.js";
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
  examMonth: "",
  examYear: "",
  admissionYear: "",
};

export default function ExternalMarksPage({ role, username }) {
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
  const [rowState, setRowState] = useState({});
  const [submitted, setSubmitted] = useState({}); // studentId -> { scoredMarks, isAbsent }
  const [internalSubmitted, setInternalSubmitted] = useState({});

  const [lookupRegNo, setLookupRegNo] = useState("");

  const setField = (key, value) => setForm((p) => ({ ...p, [key]: value }));
  const markTouched = (key) => setTouched((p) => ({ ...p, [key]: true }));

  const examDateLabel = `${form.examMonth.trim()} ${form.examYear.trim()}`.trim();
  const examDateValid = form.examMonth.trim() !== "" && /^\d{4}$/.test(form.examYear.trim());

  // ---------- data loading ----------
  useEffect(() => {
    api.getInstitutions(role).then(setInstitutions).catch(() => setInstitutions([]));
    api.getYears().then(setYears).catch(() => setYears([]));
    api.getExamSems().then(setSems).catch(() => setSems([]));
  }, [role]);

  // Institute -> its courses + its students
  useEffect(() => {
    setCourses([]);
    setStudents([]);
    setSubjects([]);
    setLookupRegNo("");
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
    setRowState({});
    setError("");
  }, [form.instId, form.courseId, form.subjectId, examDateLabel]);

  // already-submitted External marks for this subject + exam month -> rows shown locked
  function refreshSubmitted() {
    if (!form.subjectId) { setSubmitted({}); setInternalSubmitted({}); return; }
    const toMap = (list) => {
      const map = {};
      list.forEach((r) => { map[String(r.studentId)] = { scoredMarks: r.scoredMarks, isAbsent: r.isAbsent }; });
      return map;
    };
    api.getExternalMarks({ subjectId: form.subjectId }).then((l) => setSubmitted(toMap(l))).catch(() => setSubmitted({}));
    api.getExternalMarks({ subjectId: form.subjectId, examTypeId: 1 }).then((l) => setInternalSubmitted(toMap(l))).catch(() => setInternalSubmitted({}));
  }
  useEffect(refreshSubmitted, [form.subjectId]); // eslint-disable-line react-hooks/exhaustive-deps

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
    examMonth: !form.examMonth.trim() && "Month of Exam is required.",
    examYear: !/^\d{4}$/.test(form.examYear.trim()) && "Enter a 4-digit year, e.g. 2026.",
    admissionYear: !/^\d{4}$/.test(String(form.admissionYear).trim()) && "Enter a 4-digit year, e.g. 2025.",
  };
  const formValid = Object.values(formErrors).every((e) => !e);
  const fieldError = (key) =>
    touched[key] && formErrors[key] ? <small style={{ color: "#b00020" }}>{formErrors[key]}</small> : null;

  // Students of this institute + course, narrowed by Year and Year of Admission
  const shownStudents = useMemo(() => {
    const yr = String(form.admissionYear).trim();
    const yearOf = (s) => String(s.admissionYear || "").slice(0, 4);
    return students
      .filter((s) => String(s.courseId) === String(form.courseId))
      .filter(
        (s) =>
          (!form.yearId || String(s.yearId) === String(form.yearId)) &&
          (!/^\d{4}$/.test(yr) || yearOf(s) === yr),
      );
  }, [students, form.courseId, form.yearId, form.admissionYear]);

  // ---------- submit one row ----------
  async function handleRowSubmit(student) {
    setError("");
    if (!formValid) {
      setTouched({ instId: true, courseId: true, subjectId: true, yearId: true, semId: true, examMonth: true, examYear: true, admissionYear: true });
      setError("Please complete the exam details before submitting marks.");
      return;
    }
    const sid = String(student.id);
    const absent = !!rowAbsent[sid];
    const scored = rowScored[sid];

    if (!absent) {
      if (scored === "" || scored == null) return setRowState((p) => ({ ...p, [sid]: "Enter scored marks first." }));
      if (totalMarks == null) return setRowState((p) => ({ ...p, [sid]: "No External marks configured for this subject." }));
      if (Number(scored) > Number(totalMarks)) return setRowState((p) => ({ ...p, [sid]: "Cannot exceed Total." }));
      if (Number(scored) < 0) return setRowState((p) => ({ ...p, [sid]: "Cannot be negative." }));
    }

    setRowState((p) => ({ ...p, [sid]: "submitting" }));
    try {
      await api.saveExternalMarks({
        actor: username,
        courseId: Number(form.courseId),
        subjectId: Number(form.subjectId),
        yearId: Number(form.yearId),
        semId: Number(form.semId),
        examDate: examDateLabel,
        studentId: Number(student.id),
        scoredMarks: absent ? null : Number(scored),
        isAbsent: absent,
      });
      setSubmitted((p) => ({ ...p, [sid]: { scoredMarks: absent ? null : Number(scored), isAbsent: absent } }));
      setRowState((p) => ({ ...p, [sid]: "" }));
      refreshSubmitted();
    } catch (err) {
      setRowState((p) => ({ ...p, [sid]: err.message || "Could not submit." }));
    }
  }

  // ---------- Reg No lookup ----------
  const lookupStudent = useMemo(() => {
    const q = lookupRegNo.trim().toLowerCase();
    if (!q) return null;
    return students.find((s) => String(s.registerNo || "").toLowerCase() === q) || null;
  }, [students, lookupRegNo]);
  const lookupOtherCourse = lookupStudent && form.courseId && String(lookupStudent.courseId) !== String(form.courseId);
  const scoredText = (m) => (!m ? "" : m.isAbsent ? "Absent" : (m.scoredMarks ?? ""));
  const lookupExternalScored = lookupStudent ? scoredText(submitted[String(lookupStudent.id)]) : "";
  const lookupInternalScored = lookupStudent ? scoredText(internalSubmitted[String(lookupStudent.id)]) : "";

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

      {error && <div className="login-error">{error}</div>}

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
            {/* row 1 */}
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

            {/* row 2 */}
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
              <span>Month of Exam *</span>
              <input
                type="text"
                placeholder="e.g. Feb-March"
                value={form.examMonth}
                onBlur={() => markTouched("examMonth")}
                onChange={(e) => setField("examMonth", e.target.value)}
              />
              {fieldError("examMonth")}
            </label>

            <label>
              <span>Year of Exam *</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                placeholder="e.g. 2026"
                value={form.examYear}
                onBlur={() => markTouched("examYear")}
                onChange={(e) => setField("examYear", e.target.value.replace(/\D/g, ""))}
              />
              {fieldError("examYear")}
            </label>

            <label>
              <span>Year of Admission *</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                placeholder="e.g. 2025"
                value={form.admissionYear}
                onBlur={() => markTouched("admissionYear")}
                onChange={(e) => setField("admissionYear", e.target.value.replace(/\D/g, ""))}
              />
              {fieldError("admissionYear")}
            </label>

            {/* row 3 */}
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
          </div>
        </section>

        {/* ===== Students table ===== */}
        <section className="data-table-card" style={{ width: "100%" }}>
          <div className="data-table-heading"><div><h3>Student Marks</h3></div></div>

          {!form.instId || !form.courseId || !form.subjectId ? (
            <div className="table-empty" style={{ padding: "24px 8px" }}>
              <span>Select an institute, course and subject to see its students.</span>
            </div>
          ) : (
            <>
              <div style={{ marginBottom: 12, color: "var(--muted)", fontSize: "0.8rem" }}>
                {externalDivision
                  ? `Total Marks ${totalMarks} \u00b7 Pass Marks ${passMarks} (External, from Department config)`
                  : "This subject has no External Assessment total/pass marks configured yet."}
              </div>

              <div className="table-wrap data-table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Sl.No</th>
                      <th>Reg No</th>
                      <th>Student Name</th>
                      <th>Attendance</th>
                      <th>Scored Marks</th>
                      <th>Total Marks</th>
                      <th>Pass Marks</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shownStudents.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="empty-state">
                          <div className="table-empty">
                            <span>No students found for this institute, course, year and year of admission.</span>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      shownStudents.map((student, i) => {
                        const sid = String(student.id);
                        const locked = submitted[sid];
                        const absent = locked ? locked.isAbsent : !!rowAbsent[sid];
                        const scored = locked ? (locked.scoredMarks ?? "") : (rowScored[sid] ?? "");
                        const exceeds = scored !== "" && totalMarks != null && Number(scored) > Number(totalMarks);
                        const st = rowState[sid];
                        const result = !absent && scored !== "" && !exceeds ? passOrFail(scored, passMarks) : null;
                        return (
                          <tr key={sid}>
                            <td data-label="Sl.No">{i + 1}</td>
                            <td data-label="Reg No">{student.registerNo}</td>
                            <td data-label="Student Name">{student.name}</td>
                            <td data-label="Attendance">
                              <div style={{ display: "inline-flex", borderRadius: 6, overflow: "hidden", opacity: locked ? 0.6 : 1 }}>
                                <button type="button" disabled={!!locked} style={segBtn(!absent, false)}
                                  onClick={() => setRowAbsent((p) => ({ ...p, [sid]: false }))}>Present</button>
                                <button type="button" disabled={!!locked} style={segBtn(absent, true)}
                                  onClick={() => { setRowAbsent((p) => ({ ...p, [sid]: true })); setRowScored((p) => ({ ...p, [sid]: "" })); }}>Absent</button>
                              </div>
                            </td>
                            <td data-label="Scored Marks">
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
                            <td data-label="Actions">
                              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                                <button
                                  className="primary-btn"
                                  style={{ padding: "6px 12px", fontSize: "0.8rem" }}
                                  disabled={!!locked || st === "submitting" || exceeds || totalMarks == null || (!absent && scored === "")}
                                  onClick={() => handleRowSubmit(student)}
                                >
                                  {locked ? "Submitted" : st === "submitting" ? "Submitting\u2026" : "Submit"}
                                </button>
                                {st && st !== "submitting" && <small style={{ color: "#b00020" }}>{st}</small>}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>

        {/* ===== Reg No lookup ===== */}
        <section className="data-table-card" style={{ width: "100%" }}>
          <div className="data-table-heading"><div><h3>Student Marks Details</h3></div></div>

          <div className="form-grid em-lookup-grid">
            <label>
              <span>Reg No</span>
              <input
                type="text"
                placeholder={form.instId ? "Enter student Reg No" : "Select an institute first"}
                disabled={!form.instId}
                value={lookupRegNo}
                onChange={(e) => setLookupRegNo(e.target.value)}
              />
              {lookupRegNo.trim() && !lookupStudent && (
                <small style={{ color: "#b00020" }}>No student with this Reg No in the selected institute.</small>
              )}
              {lookupStudent && (
                <small style={{ color: "var(--muted)" }}>{lookupStudent.name}</small>
              )}
            </label>

            <div>
              <span style={{ display: "block", fontWeight: 800, fontSize: "1rem", color: "#0b3d3a", marginBottom: 6 }}>External Mark</span>
              <div className="em-pair form-grid">
                <label><span>Scored</span><input readOnly tabIndex={-1} value={lookupExternalScored} style={readonlyStyle} /></label>
                <label><span>Max</span><input readOnly value={lookupStudent && externalDivision ? externalDivision.maxMarks : ""} style={readonlyStyle} /></label>
                <label><span>Pass</span><input readOnly value={lookupStudent && externalDivision ? externalDivision.passMarks : ""} style={readonlyStyle} /></label>
              </div>
            </div>

            <div>
              <span style={{ display: "block", fontWeight: 800, fontSize: "1rem", color: "#0b3d3a", marginBottom: 6 }}>Internal Mark</span>
              <div className="em-pair form-grid">
                <label><span>Scored</span><input readOnly tabIndex={-1} value={lookupInternalScored} style={readonlyStyle} /></label>
                <label><span>Max</span><input readOnly value={lookupStudent && internalDivision ? internalDivision.maxMarks : ""} style={readonlyStyle} /></label>
                <label><span>Pass</span><input readOnly value={lookupStudent && internalDivision ? internalDivision.passMarks : ""} style={readonlyStyle} /></label>
              </div>
            </div>
          </div>

          {lookupStudent && !form.subjectId && (
            <div style={{ marginTop: 10, color: "var(--muted)", fontSize: "0.8rem" }}>
              Select a course and subject above to see the External and Internal marks for this student.
            </div>
          )}
          {lookupOtherCourse && (
            <div style={{ marginTop: 10, color: "#b00020", fontSize: "0.8rem" }}>
              This student belongs to a different course than the one selected above, so these marks are for the selected subject only.
            </div>
          )}
        </section>
      </div>
    </section>
  );
}