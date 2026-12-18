import { useEffect, useMemo, useState } from "react";
import { Search, ChevronLeft, ChevronRight, Plus, FileText, ToggleLeft, ToggleRight, Trash2, RotateCcw } from "lucide-react";
import * as api from "../api.js";
import ExportMenu from "../components/ExportMenu.jsx";
import Breadcrumb from "../components/Breadcrumb.jsx";
import RecordModal from "../components/RecordModal.jsx";
import StatusToggle from "../components/StatusToggle.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";

// Read-only "Academic Master" screen. The active tab is driven ENTIRELY by the
// left sidebar (Institutions / Courses / Subjects), passed in as `initialTab`.
// Each tab is a plain searchable + exportable table of ALL master records,
// showing Sl. No + name only. No add / edit / map / delete here.

const TABS = {
  institutions: { label: "Institution Master", header: "Institution" },
  courses: { label: "Course Master", header: "Course" },
  subjects: { label: "Subject Master", header: "Subject" },
};

export default function AcademicMasterPage({ initialTab, tabCommand, onNavigate, username, role }) {
  const valid = ["institutions", "courses", "subjects"];
  const [tab, setTab] = useState(valid.includes(initialTab) ? initialTab : "institutions");
  const [data, setData] = useState({ institutions: [], courses: [], subjects: [] });
  const [search, setSearch] = useState("");
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [page, setPage] = useState(1);

  const [addCourseOpen, setAddCourseOpen] = useState(false);
  const [addSubjectOpen, setAddSubjectOpen] = useState(false);
  const [regions, setRegions] = useState([]);
  const [editing, setEditing] = useState(null);   // row being viewed / edited
  const [deleting, setDeleting] = useState(null); // row waiting for delete confirmation
  const [courseCategories, setCourseCategories] = useState([]);
  const [subjectCategories, setSubjectCategories] = useState([]);
  const [coursesLoadError, setCoursesLoadError] = useState("");

  // The Course Master also includes soft-deleted courses so admins can restore
  // them; dropdown pickers elsewhere continue to use Active-only lookups.
  const byName = (a, b) => (a.name || "").localeCompare(b.name || "");
  function loadCourses() {
    api.getListCourses(true, true)
      .then((d) => {
        setData((s) => ({ ...s, courses: [...d].sort(byName) }));
        setCoursesLoadError("");
      })
      .catch((err) => setCoursesLoadError(err.message || "Could not load courses."));
  }
  function loadSubjects() {
    api.getListSubjects(true).then((d) => setData((s) => ({ ...s, subjects: [...d].sort(byName) }))).catch(() => {});
  }
  useEffect(() => {
    api.getInstitutions(role).then((d) => setData((s) => ({ ...s, institutions: [...d].sort(byName) }))).catch(() => {});
    loadCourses();
    loadSubjects();
    api.getRegions().then(setRegions).catch(() => setRegions([]));
    api.getCourseCategories().then(setCourseCategories).catch(() => {});
    api.getSubjectCategories().then(setSubjectCategories).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role]);

  const wholeNumber = (v) => /^\d+$/.test(String(v).trim()) && Number(v) >= 1;

  async function handleAddCourse(values) {
    if (!(values.name || "").trim()) throw new Error("Name of the course is required.");
    if (!values.category) throw new Error("Category is required.");
    const duration = String(values.durationMonths ?? "").trim();
    const seats = String(values.seats ?? "").trim();
    if (duration && !wholeNumber(duration)) throw new Error("Duration (in months) must be a whole number.");
    if (seats && !wholeNumber(seats)) throw new Error("No. of seats must be a whole number.");
    await api.createMasterCourse({
      name: (values.name || "").trim(),
      status: values.status || "Active",
      abbreviation: (values.abbreviation || "").trim(),
      categoryId: Number(values.category),
      qualifyingExam: (values.qualifyingExam || "").trim(),
      durationMonths: duration,
      seats,
    });
    setAddCourseOpen(false);
    loadCourses();
  }

  async function handleAddSubject(values) {
    if (!(values.name || "").trim()) throw new Error("Name of the subject is required.");
    if (!values.category) throw new Error("Category is required.");
    await api.createMasterSubject({
      name: (values.name || "").trim(),
      status: values.status || "Active",
      categoryId: Number(values.category),
    });
    setAddSubjectOpen(false);
    loadSubjects();
  }

  async function handleEditSave(values) {
    const name = (values.name || "").trim();
    if (!name) throw new Error("Name is required.");
    if (tab === "institutions") {
      const region = regions.find((r) => String(r.id) === String(values.region) || r.name === values.region);
      if (!region) throw new Error("Region is required.");
      await api.updateInstitution(editing.id, {
        name: name.toUpperCase(),
        abbreviation: (values.abbreviation || "").trim(),
        region_id: region.id,
        address: values.address || "",
        affiliatedNo: values.affiliatedNo || "",
        affiliatedTo: values.affiliatedTo || "",
        commencementDate: values.commencementDate || "",
        phone: values.phone || "",
        status: values.status || "Active",
        actor: username,
      });
      api.getInstitutions(role).then((d) => setData((s) => ({ ...s, institutions: [...d].sort(byName) }))).catch(() => {});
    } else if (tab === "courses") {
      if (!values.category) throw new Error("Category is required.");
      const duration = String(values.durationMonths ?? "").trim();
      const seats = String(values.seats ?? "").trim();
      if (duration && !wholeNumber(duration)) throw new Error("Duration (in months) must be a whole number.");
      if (seats && !wholeNumber(seats)) throw new Error("No. of seats must be a whole number.");
      await api.updateCourse(editing.id, {
        name,
        status: values.status || "Active",
        abbreviation: (values.abbreviation || "").trim(),
        categoryId: Number(values.category),
        qualifyingExam: (values.qualifyingExam || "").trim(),
        durationMonths: duration,
        seats,
        actor: username,
      });
      loadCourses();
    } else {
      if (!values.category) throw new Error("Category is required.");
      await api.updateMasterSubject(editing.id, {
        name,
        status: values.status || "Active",
        categoryId: Number(values.category),
        actor: username,
      });
      loadSubjects();
    }
    setEditing(null);
  }

  async function handleDelete(row) {
    try {
      if (tab === "institutions") await api.deleteInstitution(row.id, username);
      else if (tab === "courses") await api.deleteMasterCourse(row.id, username);
      else await api.deleteMasterSubject(row.id, username);
      if (tab === "courses") {
        loadCourses();
      } else {
        setData((s) => ({ ...s, [tab]: s[tab].filter((r) => r.id !== row.id) }));
      }
      setDeleting(null);
    } catch (err) {
      setDeleting(null);
      alert(err.message || "Could not delete this record.");
    }
  }

  // Fields + starting values of the View / Edit popup for the active tab.
  const editConfig = (() => {
    if (!editing) return null;
    const catOptions = (list, label) => [{ value: "", label }, ...list.map((c) => ({ value: String(c.id), label: c.name }))];
    if (tab === "institutions") {
      return {
        title: "Edit Institution",
        required: ["name", "region"],
        row: { ...editing, status: editing.status || "Active" },
        fields: [
          ["name", "Name of the Institution"],
          ["abbreviation", "Abbreviation"],
          ["region", "Region", [{ value: "", label: "Select Region" }, ...regions.map((r) => ({ value: String(r.id), label: r.name }))]],
          ["address", "Address"],
          ["affiliatedNo", "Affiliated No"],
          ["affiliatedTo", "Affiliated To"],
          ["commencementDate", "Date of Commencement"],
          ["phone", "Phone"],
          ["status", "Status", ["Active", "Inactive"]],
        ],
      };
    }
    if (tab === "courses") {
      return {
        title: "Edit Course",
        required: ["name", "category"],
        row: {
          ...editing,
          category: editing.category || "",
          qualifyingExam: editing.qualifyingExam || "",
          durationMonths: editing.durationMonths ?? "",
          seats: editing.seats ?? "",
          abbreviation: editing.abbreviation || "",
          status: editing.status || "Active",
        },
        fields: [
          ["name", "Name of the Course"],
          ["category", "Category", catOptions(courseCategories, "Select Category")],
          ["qualifyingExam", "Qualifying Exam"],
          ["durationMonths", "Duration (in months)"],
          ["seats", "No. of Seats"],
          ["abbreviation", "Abbreviation"],
          ["status", "Status", ["Active", "Inactive"]],
        ],
      };
    }
    return {
      title: "Edit Subject",
      required: ["name", "category"],
      row: { ...editing, category: editing.category || "", status: editing.status || "Active" },
      fields: [
        ["name", "Name of the Subject"],
        ["category", "Category", catOptions(subjectCategories, "Select Category")],
        ["status", "Status", ["Active", "Inactive"]],
      ],
    };
  })();

  async function handleToggleStatus(row) {
    const next = (row.status || "Active") === "Active" ? "Inactive" : "Active";
    // Update the row immediately so the switch feels instant.
    setData((s) => ({
      ...s,
      [tab]: s[tab].map((r) => (r.id === row.id ? { ...r, status: next } : r)),
    }));
    try {
      if (tab === "institutions") await api.setInstitutionStatus(row.id, next, username);
      else if (tab === "courses") await api.setCourseStatus(row.id, next, username);
      else await api.setMasterSubjectStatus(row.id, next, username);
    } catch (err) {
      // Revert if the save failed.
      setData((s) => ({
        ...s,
        [tab]: s[tab].map((r) => (r.id === row.id ? { ...r, status: row.status } : r)),
      }));
      alert(err.message || "Could not update status.");
    }
  }


  // Follow the sidebar click into the matching tab.
  useEffect(() => {
    if (valid.includes(initialTab)) setTab(initialTab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tabCommand, initialTab]);

  // Reset search + paging whenever the tab changes.
  useEffect(() => {
    setSearch("");
    setPage(1);
  }, [tab]);

  const meta = TABS[tab];
  const hasCategory = tab === "courses" || tab === "subjects";
  const rows = data[tab] || [];

  const filtered = useMemo(
    () => rows.filter((r) => (r.name || "").toLowerCase().includes(search.toLowerCase())),
    [rows, search],
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage));
  const pageRows = filtered.slice((page - 1) * rowsPerPage, page * rowsPerPage);

  function exportData() {
    return {
      title: meta.label,
      headers: [
        "Sl. No", meta.header,
        ...(tab === "institutions" || tab === "courses" ? ["Abbreviation"] : []),
        ...(hasCategory ? ["Category"] : []),
        "Status",
      ],
      rows: filtered.map((r, i) => [
        i + 1, r.name,
        ...(tab === "institutions" || tab === "courses" ? [r.abbreviation || ""] : []),
        ...(hasCategory ? [r.category || ""] : []),
        r.status || "Active",
      ]),
    };
  }

  const crumbLabel = { institutions: "Institutions", courses: "Courses", subjects: "Subjects" }[tab];

  return (
    <section className="content-stack" style={{ padding: "0 32px" }}>
       <Breadcrumb
        items={[
          { label: "Dashboard", onClick: () => onNavigate && onNavigate("dashboard", "overview") },
          { label: "Academic Master", onClick: () => setTab("institutions") },
          { label: crumbLabel },
        ]}
      />
      {(() => {
        const addConfig = {
          institutions: { label: "Add Institute", view: "institutions", add: "institution" },
          courses: { label: "Add Course", view: "courses", add: "course" },
          subjects: { label: "Add Subject", view: "subjects", add: "subject" },
        }[tab];
        return (
          <div className="dashboard-action-bar">
            <button
              type="button"
              className="primary-btn"
                onClick={() => {
                if (tab === "courses") setAddCourseOpen(true);
                else if (tab === "subjects") setAddSubjectOpen(true);
                else if (onNavigate) onNavigate("dashboard", addConfig.view, addConfig.add);
              }}
            >
              <Plus size={24} /> {addConfig.label}
            </button>
          </div>
        );
      })()}
      <section className="data-table-card">
        <div className="data-table-heading">
          <div>
            <h3>{meta.label}</h3>
          </div>
        </div>

        <div className="table-toolbar">
          <label className="search-box small">
            <Search size={24} />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search"
            />
          </label>
          <div className="table-toolbar-controls">
            <label className="select-box small rows-select">
              Rows
              <select
                value={rowsPerPage}
                onChange={(e) => {
                  setRowsPerPage(Number(e.target.value));
                  setPage(1);
                }}
              >
                {[5, 10, 20, 50].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <ExportMenu getData={exportData} disabled={filtered.length === 0} />
          </div>
        </div>

          <div className="table-wrap data-table-scroll">
          <table>
            <thead>
              <tr>
                <th>Sl. No</th>
                <th>{meta.header}</th>
                {(tab === "institutions" || tab === "courses") && <th>Abbreviation</th>}
                {hasCategory && <th>Category</th>}
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pageRows.length === 0 ? (
                <tr>
                    <td colSpan={4 + (tab === "institutions" || tab === "courses" ? 1 : 0) + (hasCategory ? 1 : 0)} className="empty-state">
                    <div className="table-empty">
                      <span>No records found</span>
                    </div>
                  </td>
                </tr>
              ) : (
                pageRows.map((r, i) => (
                  <tr key={r.id ?? i}>
                    <td>{(page - 1) * rowsPerPage + i + 1}</td>
                    <td style={{ textTransform: "uppercase" }}>{r.name}</td>
                    {(tab === "institutions" || tab === "courses") && <td>{r.abbreviation || "-"}</td>}
                    {hasCategory && <td>{r.category || "-"}</td>}
                    <td>
                      {/*<StatusToggle status={r.status || "Active"} onToggle={() => handleToggleStatus(r)} />*/}
                       <StatusBadge status={r.status || "Active"} />
                    </td>
                    <td>
                      <div className="action-group">
                        <button type="button" className="icon-btn" title={r.status === "Deleted" ? "Restore this course first" : "View / Edit"} disabled={tab === "courses" && r.status === "Deleted"} onClick={() => setEditing(r)}>
                          <FileText size={24} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          title={tab === "courses" && r.status === "Deleted" ? "Restore course" : (r.status || "Active") === "Active" ? "Set Inactive" : "Set Active"}
                          onClick={() => handleToggleStatus(r)}
                        >
                          {tab === "courses" && r.status === "Deleted"
                            ? <RotateCcw size={24} />
                            : (r.status || "Active") === "Active" ? <ToggleRight size={24} /> : <ToggleLeft size={24} />}
                        </button>
                        <button type="button" className="icon-btn danger" title="Delete" disabled={tab === "courses" && r.status === "Deleted"} onClick={() => setDeleting(r)}>
                          <Trash2 size={24} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="pagination">
          <span>
            {filtered.length === 0
              ? "0 of 0"
              : `${(page - 1) * rowsPerPage + 1}-${Math.min(page * rowsPerPage, filtered.length)} of ${filtered.length}`}
          </span>
          <div>
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>
              <ChevronLeft size={24} />
            </button>
            <strong>
              {page} / {totalPages}
            </strong>
            <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}>
              <ChevronRight size={24} />
            </button>
          </div>
        </div>
      </section>
      {tab === "courses" && coursesLoadError && (
        <p role="alert" className="error-message">
          Could not load Course Master: {coursesLoadError}
        </p>
      )}
      {editing && editConfig && (
        <RecordModal
          key={`${tab}-${editing.id}`}
          mode="edit"
          row={editConfig.row}
          fields={editConfig.fields}
          title={editConfig.title}
          requiredKeys={editConfig.required}
          cleanNames
          onClose={() => setEditing(null)}
          onSave={handleEditSave}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title={`Delete this ${tab === "institutions" ? "institution" : tab === "courses" ? "course" : "subject"}?`}
          message="It will be removed from the list and from every dropdown. The data is kept in the database."
          onConfirm={() => handleDelete(deleting)}
          onCancel={() => setDeleting(null)}
        />
      )}
      {addCourseOpen && (
        <RecordModal
          mode="add"
          row={{ name: "", category: "", qualifyingExam: "", durationMonths: "", seats: "", abbreviation: "", status: "Active" }}
          fields={[
            ["name", "Name of the Course"],
            ["category", "Category", [{ value: "", label: "Select Category" }, ...courseCategories.map((c) => ({ value: String(c.id), label: c.name }))]],
            ["qualifyingExam", "Qualifying Exam"],
            ["durationMonths", "Duration (in months)"],
            ["seats", "No. of Seats"],
            ["abbreviation", "Abbreviation"],
            ["status", "Status", ["Active", "Inactive"]],
          ]}
          title="Add Course"
          requiredKeys={["name", "category"]}
          cleanNames
          onClose={() => setAddCourseOpen(false)}
          onSave={handleAddCourse}
        />
      )}
      {addSubjectOpen && (
        <RecordModal
          mode="add"
          row={{ name: "", category: "", status: "Active" }}
          fields={[
            ["name", "Name of the Subject"],
            ["category", "Category", [{ value: "", label: "Select Category" }, ...subjectCategories.map((c) => ({ value: String(c.id), label: c.name }))]],
            ["status", "Status", ["Active", "Inactive"]],
          ]}
          title="Add Subject"
          requiredKeys={["name", "category"]}
          cleanNames
          onClose={() => setAddSubjectOpen(false)}
          onSave={handleAddSubject}
        />
      )}
    </section>
  );
}   