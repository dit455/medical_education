import { useState, useEffect } from "react";
import * as api from "../api.js";

// All students who failed or were absent (arrears), one row per subject.
export default function ArrearList({ refreshKey = 0, onEnter }) {
  const [list, setList] = useState([]);
  useEffect(() => { api.getArrearList().then(setList).catch(() => setList([])); }, [refreshKey]);

  const status = (x) => {
    const parts = [];
    if (x.externalFailed) parts.push(x.previousExternal == null ? "Absent" : "External Fail");
    if (x.internalFailed) parts.push("Internal Fail");
    return parts.join(", ");
  };

  return (
    <section className="data-table-card" style={{ width: "100%" }}>
      <div className="data-table-heading"><div><h3>Arrear / Absent Students ({list.length})</h3></div></div>
      <div className="table-wrap data-table-scroll">
        <table>
          <thead><tr><th>Sl.No</th><th>Reg No</th><th>Student Name</th><th>Institute</th><th>Course</th><th>Subject</th><th>Internal</th><th>External</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {list.map((x, i) => (
              <tr key={`${x.regNo}-${x.subjectId}`}>
                <td data-label="Sl.No">{i + 1}</td>
                <td data-label="Reg No">{x.regNo}</td>
                <td data-label="Student Name">{x.name}</td>
                <td data-label="Institute">{x.institute}</td>
                <td data-label="Course">{x.course}</td>
                <td data-label="Subject">{x.subject}</td>
                <td data-label="Internal" style={x.internalFailed ? { color: "#b00020", fontWeight: 700 } : undefined}>{x.internalAbsent ? "Absent" : x.internalMarks ?? "-"}</td>
                <td data-label="External" style={x.externalFailed ? { color: "#b00020", fontWeight: 700 } : undefined}>{x.previousExternal ?? "Absent"}</td>
                <td data-label="Status">{status(x)}</td>
                <td data-label="Actions"><button type="button" className="primary-btn" style={{ width: "auto" }} onClick={() => onEnter(x.regNo)}>Enter Marks</button></td>
              </tr>
            ))}
            {list.length === 0 && <tr><td colSpan={10}>No arrear or absent students.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}