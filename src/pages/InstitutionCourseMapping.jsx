import { useEffect, useMemo, useState, useCallback } from "react";
import { CircleCheck } from "lucide-react";
import * as api from "../api.js";
import DataTable from "../components/DataTable.jsx";
import MultiSelectDropdown from "../components/MultiSelectDropdown.jsx";

// Academic Mapping > Institution-Course Mapping
//   1. pick an Institution (dropdown)
//   2. tick two or more Courses (dropdown with tick boxes) + each one's duration
//   3. Save -> the mapped courses of that institution appear in the table below.

const normName = (v) =>
  String(v || "")
    .replace(/[\u2010-\u2015]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

export default function InstitutionCourseMapping({ role, username }) {
  const [institutions, setInstitutions] = useState([]);
  const [courses, setCourses] = useState([]);
  const [instId, setInstId] = useState("");
  const [mapped, setMapped] = useState([]);
  const [picked, setPicked] = useState([]); // ticked course ids
  const [durations, setDurations] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .getInstitutions(role)
      .then((d) => setInstitutions([...d].sort((a, b) => (a.name || "").localeCompare(b.name || ""))))
      .catch(() => setInstitutions([]));
    api.getListCourses().then(setCourses).catch(() => setCourses([]));
  }, [role]);

  const loadMapped = useCallback((id) => {
    if (!id) {
      setMapped([]);
      return Promise.resolve();
    }
    return api.getCourses(Number(id)).then(setMapped).catch(() => setMapped([]));
  }, []);

  useEffect(() => {
    setPicked([]);
    setDurations({});
    loadMapped(instId);
  }, [instId, loadMapped]);

  const institution = institutions.find((i) => String(i.id) === String(instId)) || null;

  // Courses not yet mapped to the chosen institution.
  const courseOptions = useMemo(
    () =>
      courses
        .filter((c) => !mapped.some((m) => normName(m.name) === normName(c.name)))
        .map((c) => ({ value: String(c.id), label: c.name })),
    [courses, mapped],
  );

  const pickedCourses = useMemo(
    () => picked.map((id) => courses.find((c) => String(c.id) === String(id))).filter(Boolean),
    [picked, courses],
  );

  const canSave = instId && pickedCourses.length > 0 && pickedCourses.every((c) => (durations[c.id] || "").trim());

  async function handleSave() {
    if (!canSave) return;
    setSaving(true);
    try {
      for (const c of pickedCourses) {
        await api.createCourse(Number(instId), {
          name: c.name.toUpperCase(),
          status: "Active",
          duration: durations[c.id],
          abbreviation: "",
          actor: username,
        });
      }
      setPicked([]);
      setDurations({});
      await loadMapped(instId);
    } catch (err) {
      alert(err.message || "Could not map courses.");
      await loadMapped(instId);
    } finally {
      setSaving(false);
    }
  }

  const tableRows = useMemo(
    () =>
      [...mapped]
        .sort((a, b) => String(a.name ?? "").localeCompare(String(b.name ?? ""), undefined, { sensitivity: "base" }))
        .map((r) => ({ ...r, region: institution?.region || "-" })),
    [mapped, institution],
  );

  async function toggleRow(row) {
    const next = row.status === "Inactive" ? "Active" : "Inactive";
    try {
      await api.updateCourse(row.id, { name: row.name, status: next, actor: username });
    } catch (err) {
      alert(err.message || "Could not update status.");
    }
    loadMapped(instId);
  }

  async function deleteRow(row) {
    try {
      await api.deleteCourse(Number(instId), row.id);
    } catch (err) {
      alert(err.message || "Could not delete this course mapping.");
    }
    loadMapped(instId);
  }

  return (
    <>
      <section className="data-table-card" style={{ overflow: "visible", marginBottom: 16 }}>
        <div className="data-table-heading">
          <div>
            <h3>Institution - Course Mapping</h3>
          </div>
        </div>

        <div className="form-grid" style={{ maxWidth: 640 }}>
          <label>
            <span>Select Institution</span>
            <select value={instId} onChange={(e) => setInstId(e.target.value)}>
              <option value="">Select Institution</option>
              {institutions.map((i) => (
                <option key={i.id} value={i.id}>
                  {String(i.name ?? "").toUpperCase()}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>{instId ? "Add Course" : "Add Course"}</span>
            <MultiSelectDropdown
              placeholder={instId ? "Select Course" : "Select an institution first"}
              options={courseOptions}
              selected={picked}
              onChange={setPicked}
              disabled={!instId}
              emptyMessage="No more courses available to add."
            />
          </label>
        </div>

        {pickedCourses.length > 0 && (
          <div style={{ marginTop: 18 }}>
            <div className="table-wrap data-table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Sl. No</th>
                    <th>Name of the Course</th>
                    <th>Region</th>
                    <th>Duration *</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {pickedCourses.map((c, i) => (
                    <tr key={c.id}>
                      <td>{i + 1}</td>
                      <td style={{ textTransform: "uppercase" }}>{c.name}</td>
                      <td>{institution?.region || "-"}</td>
                      <td>
                        <select
                          aria-label={`Duration for ${c.name}`}
                          value={durations[c.id] || ""}
                          onChange={(e) => setDurations((prev) => ({ ...prev, [c.id]: e.target.value }))}
                          style={{ width: 150, height: 36, padding: "0 8px", boxSizing: "border-box", fontSize: "1rem", borderRadius: 8, border: "1px solid #d1d5db" }}
                        >
                          <option value="" disabled>Duration</option>
                          {["1", "2", "3", "4", "5", "6"].map((d) => (
                            <option key={d} value={d}>
                              {d} {d === "1" ? "Year" : "Years"}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>Active</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="modal-actions" style={{ justifyContent: "flex-start", marginTop: 12 }}>
              <button type="button" className="secondary-btn" disabled={saving} onClick={() => { setPicked([]); setDurations({}); }}>
                Clear
              </button>
              <button type="button" className="primary-btn" disabled={!canSave || saving} onClick={handleSave}>
                <CircleCheck size={24} />
                {saving ? "Saving..." : "Save Mapping"}
              </button>
            </div>
          </div>
        )}
      </section>

      <div className="master-workspace">
        <DataTable
          key={`inst-course-${instId || "none"}`}
          title={`Course Master${institution ? ` - ${institution.name}` : ""}`}
          rows={instId ? tableRows : []}
          columns={["name", "region", "duration", "status"]}
          disabled={!instId}
          disabledHint="Select an institution to view its mapped courses"
          emptyHint={instId ? "No courses mapped" : "Select an institution to view its mapped courses"}
          onToggle={toggleRow}
          onDelete={deleteRow}
          showDeleteColumn
          deleteTitle="Delete this course mapping?"
          deleteMessage="The course will be removed from this institution. The course itself stays in the Course Master."
          statusFilterOptions={["Active", "Inactive"]}
          hideHeaderAdd
        />
      </div>
    </>
  );
}