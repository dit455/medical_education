import { Fragment, useEffect, useMemo, useState, useCallback } from "react";
import { CircleCheck } from "lucide-react";
import * as api from "../api.js";
import { ENTITY_FIELDS } from "../data.js";
import DataTable from "../components/DataTable.jsx";
import SubjectEditModal from "../components/SubjectEditModal.jsx";
import MultiSelectDropdown from "../components/MultiSelectDropdown.jsx";

// Academic Mapping > Course-Subject Mapping
//   1. pick a Course (dropdown of all courses)
//   2. tick one or more Subjects (dropdown with tick boxes)
//   3. for every ticked subject enter Year, Semester, Priority and the
//      Internal / External Max + Pass marks, then Save
//   4. the mapped subjects of the course are listed in the table below.

const MARK_FIELDS = [
  ["iaMax", "Internal Max"],
  ["iaPass", "Internal Pass"],
  ["eaMax", "External Max"],
  ["eaPass", "External Pass"],
];

const inputStyle = {
  height: 38,
  padding: "0 10px",
  boxSizing: "border-box",
  fontSize: "1rem",
  borderRadius: 8,
  border: "1px solid #d1d5db",
  width: "100%",
  background: "#fff",
};

const normName = (v) =>
  String(v || "")
    .replace(/[\u2010-\u2015]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

const num = (v) => (v === undefined || String(v).trim() === "" ? 0 : Number(v));

export default function CourseSubjectMapping({ role, username }) {
  const [courses, setCourses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [years, setYears] = useState([]);
  const [sems, setSems] = useState([]);

  const [courseId, setCourseId] = useState("");
  const [mapped, setMapped] = useState([]); // subjects already mapped to the course
  const [picked, setPicked] = useState([]); // ticked subject ids (master)
  const [entry, setEntry] = useState({}); // { [subjectId]: { year, semester, priority, iaMax, ... } }
  const [attempted, setAttempted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editRow, setEditRow] = useState(null);

  const isBoen = role === "BOEN"; // BOEN: all four mark fields mandatory

  useEffect(() => {
    api.getListCourses().then(setCourses).catch(() => setCourses([]));
    api.getListSubjects().then(setSubjects).catch(() => setSubjects([]));
    api.getYears().then(setYears).catch(() => setYears([]));
    api.getExamSems().then(setSems).catch(() => setSems([]));
  }, []);

  const loadMapped = useCallback((id) => {
    if (!id) {
      setMapped([]);
      return Promise.resolve();
    }
    return api.getSubjects(id).then(setMapped).catch(() => setMapped([]));
  }, []);

  useEffect(() => {
    setPicked([]);
    setEntry({});
    setAttempted(false);
    loadMapped(courseId);
  }, [courseId, loadMapped]);

  const courseOptions = useMemo(
    () => [...courses].sort((a, b) => (a.name || "").localeCompare(b.name || "")),
    [courses],
  );

  // Subjects not yet mapped to the chosen course.
  const subjectOptions = useMemo(
    () =>
      subjects
        .filter((s) => !mapped.some((m) => normName(m.subject) === normName(s.name)))
        .map((s) => ({ value: String(s.id), label: s.name })),
    [subjects, mapped],
  );

  const pickedSubjects = useMemo(
    () =>
      picked
        .map((id) => subjects.find((s) => String(s.id) === String(id)))
        .filter(Boolean),
    [picked, subjects],
  );

  function setField(id, field, value) {
    setEntry((prev) => ({ ...prev, [id]: { ...(prev[id] || {}), [field]: value } }));
  }

  function errorFor(id) {
    const m = entry[id] || {};
    if (!m.year) return "Select Year.";
    if (!m.semester) return "Select Semester.";
    if (!m.priority || !/^\d+$/.test(String(m.priority)) || Number(m.priority) < 1) {
      return "Priority must be a whole number (1 or more).";
    }
    if (isBoen && MARK_FIELDS.some(([k]) => m[k] === undefined || String(m[k]).trim() === "")) {
      return "Internal and External Max / Pass marks are mandatory.";
    }
    if (MARK_FIELDS.some(([k]) => Number.isNaN(num(m[k])) || num(m[k]) < 0)) {
      return "Marks must be 0 or more.";
    }
    const filled = (a, b) => String(m[a] ?? "").trim() !== "" || String(m[b] ?? "").trim() !== "";
    if (filled("iaMax", "iaPass") && num(m.iaMax) <= num(m.iaPass)) {
      return "Internal: Max marks must be greater than Pass marks.";
    }
    if (filled("eaMax", "eaPass") && num(m.eaMax) <= num(m.eaPass)) {
      return "External: Max marks must be greater than Pass marks.";
    }
    const totalMax = num(m.iaMax) + num(m.eaMax);
    const totalPass = num(m.iaPass) + num(m.eaPass);
    if (totalMax === 0 && totalPass === 0) return "Enter Internal and/or External Max and Pass marks.";
    if (totalMax === totalPass) return "Total Max marks cannot be equal to Total Pass marks.";
    return "";
  }

  const allValid = pickedSubjects.length > 0 && pickedSubjects.every((s) => !errorFor(s.id));

  async function handleSave() {
    setAttempted(true);
    if (!courseId || !allValid) return;
    setSaving(true);
    try {
      const now = new Date();
      const p = (n) => String(n).padStart(2, "0");
      const stamp = `${now.getFullYear()}${p(now.getMonth() + 1)}${p(now.getDate())}_${p(now.getHours())}${p(now.getMinutes())}${p(now.getSeconds())}`;
      for (const s of pickedSubjects) {
        const m = entry[s.id];
        await api.createSubject(Number(courseId), {
          subject: s.name.toUpperCase(),
          year_id: Number(m.year),
          sem_id: Number(m.semester),
          priority: Number(m.priority),
          status: "Active",
          divisions: [
            { examTypeId: 1, maxMarks: num(m.iaMax), passMarks: num(m.iaPass) },
            { examTypeId: 2, maxMarks: num(m.eaMax), passMarks: num(m.eaPass) },
          ],
          totalMarks: num(m.iaMax) + num(m.eaMax),
          signature_name: `${username || "user"}_${stamp}`,
          actor: username,
        });
      }
      setPicked([]);
      setEntry({});
      setAttempted(false);
      await loadMapped(courseId);
    } catch (err) {
      alert(err.message || "Could not map subjects.");
      await loadMapped(courseId);
    } finally {
      setSaving(false);
    }
  }

  // ---- table rows (flatten the Internal / External divisions) ----------
  const tableRows = useMemo(
    () =>
      [...mapped]
        .sort((a, b) => String(a.subject ?? "").localeCompare(String(b.subject ?? ""), undefined, { sensitivity: "base" }))
        .map((r) => {
          const ia = (r.divisions || []).find((d) => d.examTypeId === 1);
          const ea = (r.divisions || []).find((d) => d.examTypeId === 2);
          return {
            ...r,
            iaMax: ia ? ia.maxMarks : "-",
            iaPass: ia ? ia.passMarks : "-",
            eaMax: ea ? ea.maxMarks : "-",
            eaPass: ea ? ea.passMarks : "-",
          };
        }),
    [mapped],
  );

  const resolveId = (list, value) => {
    if (!value) return null;
    const hit = list.find((x) => String(x.id) === String(value) || x.name === value);
    return hit ? hit.id : null;
  };

  async function toggleRow(row) {
    const next = row.status === "Inactive" ? "Active" : "Inactive";
    try {
      await api.updateSubject(row.id, {
        subject: row.subject,
        year_id: resolveId(years, row.year),
        sem_id: resolveId(sems, row.semester),
        priority: row.priority,
        status: next,
        actor: username,
      });
    } catch (err) {
      alert(err.message || "Could not update status.");
    }
    loadMapped(courseId);
  }

  async function deleteRow(row) {
    try {
      await api.deleteSubject(row.id);
    } catch (err) {
      alert(err.message || "Could not delete this subject mapping.");
    }
    loadMapped(courseId);
  }

  // Same save logic the old Subjects screen used for the edit popup.
  async function handleEditSave(values) {
    try {
      await api.updateSubject(editRow.id, {
        courseId: Number(courseId),
        subject: values.subjectName.trim(),
        yearId: resolveId(years, values.year) || years[0]?.id || null,
        semId: resolveId(sems, values.semester) || sems[0]?.id || null,
        priority: values.priority || 1,
        status: "Active",
        divisions: values.divisions,
        effectiveDate: values.effectiveDate,
        totalMarks: values.totalMarks,
        signatureName: values.signatureName,
        actor: username,
      });
      loadMapped(courseId);
    } catch (err) {
      alert(err.message);
    }
  }

  const selectedCourse = courses.find((c) => String(c.id) === String(courseId)) || null;

  return (
    <>
      <section className="data-table-card" style={{ overflow: "visible", marginBottom: 16 }}>
        <div className="data-table-heading">
          <div>
            <h3>Course - Subject Mapping</h3>
          </div>
        </div>

        <div className="form-grid" style={{ maxWidth: 640 }}>
          <label>
            <span>Select Course</span>
            <select value={courseId} onChange={(e) => setCourseId(e.target.value)}>
              <option value="">Select Course</option>
              {courseOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  {String(c.name ?? "").toUpperCase()}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>{courseId ? "Add Subject" : "Add Subject"}</span>
            <MultiSelectDropdown
              placeholder={courseId ? "Select Subject" : "Select a course first"}
              options={subjectOptions}
              selected={picked}
              onChange={setPicked}
              disabled={!courseId}
              emptyMessage="No more subjects available to add."
            />
          </label>
        </div>

        {pickedSubjects.length > 0 && (
          <div style={{ marginTop: 18 }}>
            <div className="table-wrap data-table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Sl. No</th>
                    <th>Name of the Subject</th>
                    <th>Year *</th>
                    <th>Semester *</th>
                    <th>Priority *</th>
                    <th>Internal Max{isBoen && " *"}</th>
                    <th>Internal Pass{isBoen && " *"}</th>
                    <th>External Max{isBoen && " *"}</th>
                    <th>External Pass{isBoen && " *"}</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {pickedSubjects.map((s, i) => {
                    const m = entry[s.id] || {};
                    const err = errorFor(s.id);
                    const total =
                      String(m.iaMax ?? "").trim() !== "" || String(m.eaMax ?? "").trim() !== ""
                        ? num(m.iaMax) + num(m.eaMax)
                        : "-";
                    const markInput = (field) => (
                      <input
                        type="number"
                        min="0"
                        style={{ ...inputStyle, minWidth: 90 }}
                        value={m[field] ?? ""}
                        onChange={(e) => setField(s.id, field, e.target.value)}
                        onWheel={(e) => e.currentTarget.blur()}
                      />
                    );
                    return (
                      <Fragment key={s.id}>
                        <tr>
                          <td>{i + 1}</td>
                          <td style={{ textTransform: "uppercase" }}>{s.name}</td>
                          <td>
                            <select style={{ ...inputStyle, minWidth: 120 }} value={m.year || ""} onChange={(e) => setField(s.id, "year", e.target.value)}>
                              <option value="">Year</option>
                              {years.map((y) => (
                                <option key={y.id} value={y.id}>{y.name}</option>
                              ))}
                            </select>
                          </td>
                          <td>
                            <select style={{ ...inputStyle, minWidth: 140 }} value={m.semester || ""} onChange={(e) => setField(s.id, "semester", e.target.value)}>
                              <option value="">Semester</option>
                              {sems.map((x) => (
                                <option key={x.id} value={x.id}>{x.name}</option>
                              ))}
                            </select>
                          </td>
                          <td>
                            <input
                              type="number"
                              min="1"
                              style={{ ...inputStyle, minWidth: 80 }}
                              value={m.priority ?? ""}
                              onChange={(e) => setField(s.id, "priority", e.target.value)}
                              onWheel={(e) => e.currentTarget.blur()}
                            />
                          </td>
                          <td>{markInput("iaMax")}</td>
                          <td>{markInput("iaPass")}</td>
                          <td>{markInput("eaMax")}</td>
                          <td>{markInput("eaPass")}</td>
                          <td>{total}</td>
                        </tr>
                        {(attempted || Object.keys(m).length > 0) && err && (
                          <tr>
                            <td />
                            <td colSpan={9} style={{ color: "#b00020", fontSize: "0.85rem" }}>{err}</td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="modal-actions" style={{ justifyContent: "flex-start", marginTop: 12 }}>
              <button type="button" className="secondary-btn" disabled={saving} onClick={() => { setPicked([]); setEntry({}); setAttempted(false); }}>
                Clear
              </button>
              <button type="button" className="primary-btn" disabled={saving} onClick={handleSave}>
                <CircleCheck size={24} />
                {saving ? "Saving..." : "Save Mapping"}
              </button>
            </div>
          </div>
        )}
      </section>

      <div className="master-workspace">
        <DataTable
          key={`course-subject-${courseId || "none"}`}
          title={`Subject Master${selectedCourse ? ` - ${selectedCourse.name}` : ""}`}
          rows={courseId ? tableRows : []}
          columns={["subject", "year", "semester", "priority", "iaMax", "iaPass", "eaMax", "eaPass", "totalMax", "totalPass", "status"]}
          fields={ENTITY_FIELDS.boardSubject}
          selectedId={editRow?.id || null}
          disabled={!courseId}
          disabledHint="Select a course to view its mapped subjects"
          emptyHint={courseId ? "No subjects mapped" : "Select a course to view its mapped subjects"}
          onSelect={(row) => setEditRow(row)}
          onToggle={toggleRow}
          onDelete={deleteRow}
          hideSemesterFilter
          showDeleteColumn
          deleteTitle="Delete this subject mapping?"
          deleteMessage="The subject will be removed from this course. The subject itself stays in the Subject Master."
          statusFilterOptions={["Active", "Inactive"]}
          wide
          hideHeaderAdd
        />
      </div>

      {editRow && (
        <SubjectEditModal
          role={role}
          course={selectedCourse}
          subject={editRow}
          subjectCount={mapped.length}
          yearOptions={years}
          semOptions={sems}
          username={username}
          onClose={() => setEditRow(null)}
          onDelete={deleteRow}
          onSave={async (values) => {
            await handleEditSave(values);
            setEditRow(null);
          }}
        />
      )}
    </>
  );
}