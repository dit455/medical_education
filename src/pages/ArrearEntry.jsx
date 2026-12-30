import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Search } from "lucide-react";
import * as api from "../api.js";
import AlertDialog from "../components/AlertDialog.jsx";

// Internal Marks Management -> Exam Type = Arrear
// A read-only list of every student who failed or was absent in the selected subject
// (with the marks). A Reg No can be searched to show just that student.
// To let a student rewrite the exam, add him in Regular mode (Reg No + Add).

const failStyle = { color: "#b00020", fontWeight: 700 };

export default function ArrearEntry({ instId, courseId, subjectId, admissionYear, ready, onNotReady, addSlot }) {
  const [list, setList] = useState([]);
  const [searchText, setSearchText] = useState("");
  const [searchReg, setSearchReg] = useState(""); // applied only when Search is clicked
  const [alert, setAlert] = useState(null);

  // the list follows the selected course / subject / admission year
  useEffect(() => {
    setSearchText(""); setSearchReg("");
    if (!ready) { setList([]); return; }
    let live = true;
    api.getArrearStudents({ instId, courseId, subjectId, admissionYear })
      .then((l) => { if (live) setList(l); })
      .catch((err) => { if (live) { setList([]); setAlert(err.message); } });
    return () => { live = false; };
  }, [instId, courseId, subjectId, admissionYear, ready]);

  function searchStudent() {
    if (!ready) return onNotReady();
    setSearchReg(searchText.trim());
  }

  const sameYear = (r) => !admissionYear || String(r.admissionYear || "") === String(admissionYear).slice(0, 4);
  const rows = list.filter((r) => sameYear(r) && (!searchReg || String(r.regNo).trim().toLowerCase() === searchReg.toLowerCase()));
  // failed students that exist, but under another Year of Admission
  const otherYears = [...new Set(list.filter((r) => !sameYear(r)).map((r) => r.admissionYear || "unknown"))];

  return (
    <>
      {/* Reg No + Search: drawn inside the Exam Details card (same page) */}
      {addSlot && createPortal(
        <div className="form-grid" style={{ gridTemplateColumns: "minmax(180px, 300px) auto", justifyContent: "start", alignItems: "end", marginTop: 16 }}>
          <label>
            <span>Reg No *</span>
            <input value={searchText} placeholder="Enter student Reg No"
              onChange={(e) => { setSearchText(e.target.value); if (!e.target.value.trim()) setSearchReg(""); }} />
          </label>
          <button type="button" className="primary-btn" style={{ width: "auto", minHeight: 44, padding: "0 28px" }} onClick={searchStudent}>
            <Search size={18} /> Search
          </button>
        </div>,
        addSlot,
      )}

      <section className="data-table-card" style={{ width: "100%" }}>
        <div className="data-table-heading"><div><h3>Student Marks</h3></div></div>
        <div style={{ marginBottom: 12, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <span className="primary-btn" style={{ cursor: "default", display: "inline-flex", alignItems: "center", gap: 10, width: "auto", fontSize: "1rem" }}>
            Total Arrear Students
            <strong style={{ background: "#fff", color: "#0b3d3a", borderRadius: 6, padding: "2px 12px", fontSize: "1.2rem" }}>{rows.length}</strong>
          </span>
        </div>
        <div className="table-wrap data-table-scroll">
          <table>
            <thead>
              <tr>
                <th>Sl.No</th><th>Reg No</th><th>Student Name</th><th>Previous Exam</th>
                <th>Internal Scored</th><th>Internal Total / Pass</th><th>Internal Result</th>
                <th>External Scored</th><th>External Total / Pass</th><th>External Result</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="empty-state">
                    <div className="table-empty">
                      <span>{!ready ? "Select all the exam details to see the arrear students." : searchReg ? `No arrear student found with Reg No ${searchReg}.` : "No arrear students for this selection."}
                        {ready && otherYears.length > 0 && !searchReg && (
                          <><br />Failed students exist for Year of Admission {otherYears.join(", ")}. Change Year of Admission to see them.</>
                        )}</span>
                    </div>
                  </td>
                </tr>
              ) : rows.map((a, i) => (
                <tr key={a.studentId}>
                  <td data-label="Sl.No">{i + 1}</td>
                  <td data-label="Reg No">{a.regNo}</td>
                  <td data-label="Student Name">{a.name}</td>
                  <td data-label="Previous Exam">{a.previousExam || "-"}</td>
                  <td data-label="Internal Scored" style={a.internalFailed ? failStyle : undefined}>{a.internalAbsent ? "Absent" : a.internalMarks ?? "-"}</td>
                  <td data-label="Internal Total / Pass">{a.internalTotal ?? "-"} / {a.internalPass ?? "-"}</td>
                  <td data-label="Internal Result" style={{ color: a.internalFailed ? "#b00020" : "#1e7e34", fontWeight: 700 }}>{a.internalFailed ? "Fail" : "Pass"}</td>
                  <td data-label="External Scored" style={a.externalFailed ? failStyle : undefined}>{!a.externalEntered ? "-" : a.previousExternal ?? "Absent"}</td>
                  <td data-label="External Total / Pass">{a.totalMarks ?? "-"} / {a.passMarks ?? "-"}</td>
                  <td data-label="External Result" style={{ color: a.externalFailed ? "#b00020" : "#1e7e34", fontWeight: 700 }}>{!a.externalEntered ? "-" : a.externalFailed ? (a.previousExternal == null ? "Absent" : "Fail") : "Pass"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {alert && <AlertDialog message={alert} onClose={() => setAlert(null)} />}
    </>
  );
}