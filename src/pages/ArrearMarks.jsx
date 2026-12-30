import { useState, useEffect } from "react";
import { Search } from "lucide-react";
import * as api from "../api.js";
import AlertDialog from "../components/AlertDialog.jsx";
import ArrearList from "./ArrearList.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";

// same Present / Absent switch as the Regular marks table
const segBtn = (active, danger) => ({
  padding: "6px 12px",
  border: "1px solid var(--line)",
  cursor: "pointer",
  fontWeight: 700,
  fontSize: "0.8rem",
  background: active ? (danger ? "#b00020" : "#1e7e34") : "#fff",
  color: active ? "#fff" : "var(--muted)",
});

function PresentAbsent({ absent, disabled, onPresent, onAbsent }) {
  return (
    <div style={{ display: "inline-flex", borderRadius: 6, overflow: "hidden", opacity: disabled ? 0.6 : 1 }}>
      <button type="button" disabled={disabled} style={segBtn(!absent, false)} onClick={onPresent}>Present</button>
      <button type="button" disabled={disabled} style={segBtn(absent, true)} onClick={onAbsent}>Absent</button>
    </div>
  );
}

export default function ArrearMarks({ username, examType, onExamType, initialReg = "" }) {
  const [refresh, setRefresh] = useState(0);
  const [regNo, setRegNo] = useState(initialReg);
  const [data, setData] = useState(null);
  const [marks, setMarks] = useState({});
  const [absent, setAbsent] = useState({});
  const [internal, setInternal] = useState({});
  const [absentInt, setAbsentInt] = useState({});
  const [alert, setAlert] = useState(null);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (initialReg) { setRegNo(initialReg); search(initialReg); } }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function search(reg = regNo) {
    setData(null); setMarks({}); setAbsent({}); setInternal({}); setAbsentInt({}); setAbsentInt({});
    if (!String(reg).trim()) return setAlert("Enter the Reg No.");
    try {
      const result = await api.getArrears(String(reg).trim());
      if (!result.arrears.length) return setAlert("No arrear for this Reg No.");
      setData(result);
    } catch (err) { setAlert(err.message); }
  }

  async function submit() {
    setConfirm(false); setBusy(true);
    try {
      const rows = data.arrears
        .filter(isFilled)
        .map((a) => ({ subjectId: a.subjectId, scoredMarks: marks[a.subjectId], isAbsent: !!absent[a.subjectId], internalMarks: internal[a.subjectId], isInternalAbsent: !!absentInt[a.subjectId] }));
      const out = await api.submitArrear({ actor: username, regNo: regNo.trim(), rows });
      setAlert(out.results.map((r) => `${r.subject}: ${r.result}`).join("\n"));
      setMarks({}); setAbsent({}); setInternal({}); setAbsentInt({});
      setRefresh((n) => n + 1);
      const fresh = await api.getArrears(regNo.trim());
      setData(fresh.arrears.length ? fresh : null); // show the updated marks
    } catch (err) { setAlert(err.message); }
    finally { setBusy(false); }
  }

  // a subject is ready when everything that failed has a new entry
  const isFilled = (a) =>
    (a.externalFailed && (absent[a.subjectId] || (marks[a.subjectId] ?? "") !== "")) ||
    (a.internalFailed && (absentInt[a.subjectId] || (internal[a.subjectId] ?? "") !== ""));
  const filled = data ? data.arrears.some(isFilled) : false;

  return (
    <>
    <section className="data-table-card" style={{ width: "100%" }}>
      <div className="data-table-heading"><div><h3>Exam Details</h3></div></div>
      <div className="form-grid" style={{ gridTemplateColumns: "minmax(180px, 260px) minmax(160px, 240px) auto", justifyContent: "start", alignItems: "end", marginTop: 8 }}>
        <label><span>Exam Type</span>
          <select value={examType} onChange={(e) => onExamType(e.target.value)}>
            <option>Regular</option>
            <option>Arrear</option>
          </select>
        </label>
        <label><span>Reg No *</span><input value={regNo} placeholder="Enter student Reg No" onChange={(e) => { setRegNo(e.target.value); setData(null); }} onKeyDown={(e) => e.key === "Enter" && search()} /></label>
        <button type="button" className="primary-btn" style={{ width: "auto", minHeight: 44, padding: "0 28px" }} onClick={() => search()}><Search size={18} /> Search</button>
      </div>
    </section>

    {data && (
    <section className="data-table-card" style={{ width: "100%" }}>
      <div className="data-table-heading"><div><h3>Student Marks</h3></div></div>
      {data && (
        <>
          <p><strong>{data.name}</strong> · {data.course} · {data.institute}</p>
          <div className="table-wrap data-table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Sl.No</th><th>Subject</th><th>Year</th><th>Previous Exam</th>
                  <th>Internal Scored</th><th>Internal Total / Pass</th><th>Internal Attendance</th><th>New Internal</th>
                  <th>External Scored</th><th>External Total / Pass</th><th>External Attendance</th><th>New External</th>
                </tr>
              </thead>
              <tbody>
                {data.arrears.map((a, i) => (
                  <tr key={a.subjectId}>
                    <td data-label="Sl.No">{i + 1}</td>
                    <td data-label="Subject">{a.subject}</td>
                    <td data-label="Year">{a.year}</td>
                    <td data-label="Previous Exam">{a.previousExam}</td>
                    <td data-label="Internal Scored" style={a.internalFailed ? { color: "#b00020", fontWeight: 700 } : undefined}>
                      {a.internalAbsent ? "Absent" : a.internalMarks ?? "-"}{a.internalFailed ? " (Fail)" : ""}
                    </td>
                    <td data-label="Internal Total / Pass">{a.internalTotal ?? "-"} / {a.internalPass ?? "-"}</td>
                    <td data-label="Internal Attendance">
                      <PresentAbsent absent={!!absentInt[a.subjectId]} disabled={!a.internalFailed}
                        onPresent={() => setAbsentInt((p) => ({ ...p, [a.subjectId]: false }))}
                        onAbsent={() => { setAbsentInt((p) => ({ ...p, [a.subjectId]: true })); setInternal((p) => ({ ...p, [a.subjectId]: "" })); }} />
                    </td>
                    <td data-label="New Internal">
                      <input type="number" min="0" max={a.internalTotal ?? undefined} style={{ width: 90 }}
                        disabled={!a.internalFailed || !!absentInt[a.subjectId]} value={internal[a.subjectId] ?? ""}
                        onWheel={(e) => e.currentTarget.blur()}
                        onChange={(e) => setInternal((p) => ({ ...p, [a.subjectId]: e.target.value }))} />
                    </td>
                    <td data-label="External Scored" style={a.externalFailed ? { color: "#b00020", fontWeight: 700 } : undefined}>
                      {!a.externalEntered ? "-" : a.previousExternal ?? "Absent"}{a.externalFailed ? " (Fail)" : ""}
                    </td>
                    <td data-label="External Total / Pass">{a.totalMarks} / {a.passMarks}</td>
                    <td data-label="External Attendance">
                      <PresentAbsent absent={!!absent[a.subjectId]} disabled={!a.externalFailed}
                        onPresent={() => setAbsent((p) => ({ ...p, [a.subjectId]: false }))}
                        onAbsent={() => { setAbsent((p) => ({ ...p, [a.subjectId]: true })); setMarks((p) => ({ ...p, [a.subjectId]: "" })); }} />
                    </td>
                    <td data-label="New External">
                      <input type="number" min="0" max={a.totalMarks} step="0.01" style={{ width: 90 }}
                        disabled={!a.externalFailed || !!absent[a.subjectId]} value={marks[a.subjectId] ?? ""}
                        onWheel={(e) => e.currentTarget.blur()}
                        onChange={(e) => setMarks((p) => ({ ...p, [a.subjectId]: e.target.value }))} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 16 }}>
            <button type="button" className="primary-btn" style={{ width: "auto" }} disabled={busy || !filled} onClick={() => setConfirm(true)}>Submit</button>
          </div>
        </>
      )}
    </section>
    )}
    {confirm && <ConfirmDialog title="Submit arrear marks?" message={`Submit arrear marks of ${data.name}?`} confirmLabel="Submit" confirmClass="primary-btn" onConfirm={submit} onCancel={() => setConfirm(false)} />}
    {alert && <AlertDialog message={alert} onClose={() => setAlert(null)} />}
      <ArrearList refreshKey={refresh} onEnter={(reg) => { setRegNo(reg); search(reg); window.scrollTo({ top: 0, behavior: "smooth" }); }} />
    </>
  );
}