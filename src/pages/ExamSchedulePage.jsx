import { useState, useEffect } from "react";
import * as api from "../api.js";

export default function ExamSchedulePage() {
  const [list, setList] = useState([]);
  const [month, setMonth] = useState("");
  const [year, setYear] = useState("");
  const [error, setError] = useState("");
  const load = () => api.getExamMonths().then(setList).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  async function add() {
    setError("");
    try {
      await api.addExamMonth({ month, year });
      setMonth(""); setYear(""); load();
    } catch (e) { setError(e.message); }
  }
  async function remove(item) {
    setError("");
    try { await api.deleteExamMonth(item.id); load(); } catch (e) { setError(e.message); }
  }

  return (
    <section className="content-stack" style={{ width: "100%", maxWidth: "none", padding: "0 32px" }}>
      <div className="page-heading"><div><h2>Exam Schedule</h2></div></div>
      {error && <div className="login-error">{error}</div>}
      <section className="data-table-card" style={{ width: "100%" }}>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", gap: 16, marginBottom: 14 }}>
          <div className="form-grid" style={{ flex: "1 1 420px", margin: 0 }}>
          <label><span>Month of Exam *</span><input value={month} placeholder="e.g. Aug-Sept" onChange={(e) => setMonth(e.target.value)} /></label>
          <label><span>Year of Exam *</span><input value={year} maxLength={4} placeholder="e.g. 2027" onChange={(e) => setYear(e.target.value.replace(/\D/g, ""))} /></label>
        </div>
                  <button type="button" className="primary-btn" style={{ width: "auto", flex: "0 0 auto", minHeight: 44, padding: "6px 24px", fontSize: "0.85rem" }} disabled={!month.trim() || year.length !== 4} onClick={add}>Add</button>
        </div>
        <div className="table-wrap data-table-scroll">
          <table>
            <thead><tr><th>Sl.No</th><th>Month</th><th>Year</th><th>Actions</th></tr></thead>
            <tbody>
              {list.map((x, i) => (
                <tr key={x.id}>
                  <td data-label="Sl.No">{i + 1}</td><td data-label="Month">{x.month}</td><td data-label="Year">{x.year}</td>
                  <td data-label="Actions"><button type="button" className="primary-btn" style={{ background: "#b00020" }} onClick={() => remove(x)}>Delete</button></td>
                </tr>
              ))}
              {list.length === 0 && <tr><td colSpan={4}>No exam months added yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  );
}