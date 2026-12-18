import { useState, useRef } from "react";
import { Printer, Search, Download } from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as api from "../api.js";
import { publicAsset } from "../publicAsset.js";

// Marksheet (Department -> BOME / BOEN)
// Type a student's Reg No -> the Statement of Marks is generated from the
// Internal + External marks already entered. Print / "Save as PDF" from the
// browser's print dialog.

const BOARD_TITLE = {
  BOME: "BOARD OF MEDICAL EDUCATION",
  BOEN: "BOARD OF EXAMINATION FOR NURSES",
};

const cell = (extra) => ({ border: "1px solid #1d2b6b", padding: "6px 6px", textAlign: "center", ...extra });
const show = (v) => (v === null || v === undefined || v === "" ? "-" : v);

export default function MarksheetPage({ role }) {
  const [regNo, setRegNo] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [examLabel, setExamLabel] = useState("");
  const [overall, setOverall] = useState("");
  const latest = useRef(0);

  async function generate(reg) {
    const value = (reg ?? regNo).trim();
    if (!value) { setError("Enter a Register No."); setData(null); return; }
    const myRequest = ++latest.current;
    setLoading(true);
    setError("");
    try {
      const res = await api.getMarksheet(value);
      if (myRequest !== latest.current) return; // a newer search replaced this one
      setData(res);
      setExamLabel(res.examLabel || "");
      setOverall(res.overall || "");
    } catch (err) {
      if (myRequest !== latest.current) return;
      setData(null);
      setError(err.message || "Could not generate the marksheet.");
    } finally {
      if (myRequest === latest.current) setLoading(false);
    }
  }

  const student = data?.student;
  const subjects = data?.subjects || [];
  const board = BOARD_TITLE[role] || "BOARD OF EXAMINATION";

  async function savePdf() {
    const doc = new jsPDF({ unit: "mm", format: "a4" });
    const blue = [29, 43, 107];
    const write = (text, x, y, size = 10, bold = false, align = "left") => {
      doc.setFont("times", bold ? "bold" : "normal").setFontSize(size);
      doc.text(String(text ?? ""), x, y, { align });
    };
    const emblem = await new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = publicAsset("images/emblem_black.png");
    });
    if (emblem) doc.addImage(emblem, "PNG", 105 - (8 * emblem.width) / emblem.height, 14, (16 * emblem.width) / emblem.height, 16);
    write("GOVERNMENT OF PUDUCHERRY", 105, 36, 11, false, "center");
    doc.setTextColor(...blue);
    write(board, 105, 43, 16, true, "center");
    write("STATEMENT OF MARKS", 105, 49, 12, true, "center");
    doc.setTextColor(0);

    autoTable(doc, {
      startY: 54, theme: "plain", margin: { left: 14, right: 14 },
      styles: { font: "times", fontSize: 10, cellPadding: 1 },
      columnStyles: { 0: { cellWidth: 110 } },
      body: [
        [`Name : ${student.name}`, `Register No. : ${student.registerNo}`],
        [`Course : ${student.course}`, `Sex : ${student.gender}`],
        [`Institute : ${student.institute}`, `Month & Year of Exam : ${examLabel}`],
        ["", `Year of Admission : ${student.yearOfAdmission}`],
      ],
    });

    const group = (content, colSpan) => ({ content, colSpan });
    autoTable(doc, {
      startY: doc.lastAutoTable.finalY + 4, theme: "grid", margin: { left: 14, right: 14 },
      styles: { font: "times", fontSize: 8.5, halign: "center", valign: "middle", textColor: 0, lineColor: blue, lineWidth: 0.2, cellPadding: 1.6 },
      headStyles: { fillColor: [255, 255, 255], fontStyle: "bold" },
      columnStyles: { 0: { cellWidth: 14 }, 1: { cellWidth: 46, halign: "left" }, 10: { cellWidth: 29 } },
      head: [
        [{ content: "Year / Sem No.", rowSpan: 2 }, { content: "Subject / Title", rowSpan: 2 },
          group("External", 3), group("Internal", 3), group("Total", 4)],
        ["Max", "Scored", "R", "Max", "Scored", "R", "Max", "Scored", "Words", "R"],
      ],
      body: subjects.map((x) => [x.year, x.subject,
        show(x.theory.max), show(x.theory.scored), x.theory.result,
        show(x.internal.max), show(x.internal.scored), x.internal.result,
        show(x.total.max), show(x.total.scored), x.total.words, x.total.result]),
    });

    let y = doc.lastAutoTable.finalY + 8;
    if (y > 235) { doc.addPage(); y = 25; }
    write("------------------------------ End of Marksheet ------------------------------", 105, y, 9, false, "center");
    if (overall) write(`Result : ${overall}`, 14, y + 5, 10, true);
    write("Minimum for pass : 50 percent in External & Internal Assessment separately.", 14, y + 10, 8.5);
    write("R-Result, P-Pass, F-Fail, A-Absent", 196, y + 15, 8.5, false, "right");
    write("GGGH&PGI", 14, y + 32, 9);
    write("Puducherry - 605 001", 14, y + 36, 9);
    write("Date :", 14, y + 43, 9);
    write("Seal :", 105, y + 43, 9, false, "center");
    write("Controller of Examinations", 196, y + 43, 10, true, "right");

    for (let page = 1; page <= doc.getNumberOfPages(); page += 1) {
      doc.setPage(page).setDrawColor(...blue);
      doc.setLineWidth(0.6).rect(8, 8, 194, 281);
      doc.setLineWidth(0.2).rect(9.5, 9.5, 191, 278);
    }
    doc.save(`Marksheet_${student.registerNo}.pdf`);
  }

  return (
    <section className="content-stack" style={{ width: "100%", maxWidth: "none", padding: "0 32px" }}>
      <style>{`
        .ms-sheet { background: #fff; color: #111; border: 3px double #1d2b6b; padding: 28px 32px; max-width: 980px; margin: 0 auto; font-family: "Times New Roman", serif; }
        .ms-sheet table { border-collapse: collapse; width: 100%; font-size: 0.9rem; }
        /* keep a real table on small screens and on paper */
        .ms-sheet table { display: table !important; min-width: 0 !important; }
        .ms-sheet thead { display: table-header-group !important; }
        .ms-sheet tbody { display: table-row-group !important; }
        .ms-sheet tr { display: table-row !important; padding: 0 !important; break-inside: avoid; }
        .ms-sheet th, .ms-sheet td { display: table-cell !important; border: 1px solid #1d2b6b !important; white-space: normal; }
        .ms-sheet td::before { content: none !important; }
        .ms-sheet table { border-collapse: collapse !important; border-spacing: 0 !important; border-radius: 0 !important; box-shadow: none !important; }
        .ms-sheet thead, .ms-sheet tr, .ms-sheet th, .ms-sheet td { position: static !important; border-radius: 0 !important; box-shadow: none !important; background: #fff !important; }
        @media print {
          @page { size: A4 portrait; margin: 8mm; }
          body *:not(:has(.ms-print-area)):not(.ms-print-area):not(.ms-print-area *) { display: none !important; }
          html, body, body :has(.ms-print-area) { display: block !important; position: static !important; margin: 0 !important; padding: 0 !important; width: auto !important; height: auto !important; min-height: 0 !important; overflow: visible !important; background: #fff !important; box-shadow: none !important; }
          .ms-sheet { max-width: none; margin: 0; padding: 6mm; }
          .ms-sheet table { font-size: 9pt !important; }
          .ms-sheet th, .ms-sheet td { padding: 4px 3px !important; color: #000 !important; }
          .ms-sheet div[style*="overflow"] { overflow: visible !important; }
        }
      `}</style>

      <div className="page-heading">
        <div><h2>Marksheet</h2></div>
      </div>

      {/* ===== search ===== */}
      <section className="data-table-card" style={{ width: "100%", marginBottom: 20 }}>
        <div className="form-grid" style={{ display: "grid", gridTemplateColumns: "minmax(220px, 360px) auto", gap: 16, alignItems: "end" }}>
          <label>
            <span>Reg No *</span>
            <input
              type="text"
              autoFocus
              placeholder="Enter student Reg No"
              value={regNo}
              onChange={(e) => { latest.current += 1; setRegNo(e.target.value); setData(null); setError(""); setLoading(false); }}
              onKeyDown={(e) => { if (e.key === "Enter") generate(); }}
            />
          </label>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button type="button" className="primary-btn" onClick={() => generate()} disabled={loading}>
              <Search size={18} /> {loading ? "Generating\u2026" : "Generate"}
            </button>
            {student && subjects.length > 0 && (
              <button type="button" className="secondary-btn" onClick={() => window.print()}>
                <Printer size={18} /> Print
              </button>
            )}
            {student && subjects.length > 0 && (
              <button type="button" className="secondary-btn" onClick={savePdf}>
                <Download size={18} /> Save PDF
              </button>
            )}
          </div>
        </div>


        {error && <div className="login-error" style={{ marginTop: 14 }}>{error}</div>}
        {data?.message && <div style={{ marginTop: 14, color: "var(--muted)" }}>{data.message}</div>}
      </section>

      {/* ===== the marksheet ===== */}
      {student && subjects.length > 0 && (
        <div className="ms-print-area">
          <div className="ms-sheet">
            <div style={{ textAlign: "center", marginBottom: 14 }}>
              <img src={publicAsset("images/emblem_black.png")} alt="" style={{ height: 64 }} onError={(e) => { e.currentTarget.style.display = "none"; }} />
              <div style={{ fontSize: "0.95rem", letterSpacing: 1 }}>GOVERNMENT OF PUDUCHERRY</div>
              <div style={{ fontSize: "1.45rem", fontWeight: 800, color: "#1d2b6b" }}>{board}</div>
              <div style={{ fontSize: "1.05rem", fontWeight: 800, color: "#1d2b6b" }}>STATEMENT OF MARKS</div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: "6px 24px", marginBottom: 14, fontSize: "0.95rem" }}>
              <div><b>Name</b> : {student.name}</div>
              <div><b>Register No.</b> : {student.registerNo}</div>
              <div><b>Course</b> : {student.course}</div>
              <div><b>Sex</b> : {student.gender}</div>
              <div><b>Institute</b> : {student.institute}</div>
              <div>
                <div><b>Month &amp; Year of Exam</b> : {examLabel}</div>
                <div style={{ marginTop: 6 }}><b>Year of Admission</b> : {student.yearOfAdmission}</div>
              </div>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table>
                <thead>
                  <tr>
                    <th style={cell({ width: 70 })} rowSpan={2}>Year / Sem No.</th>
                    <th style={cell()} rowSpan={2}>Subject / Title</th>
                    <th style={cell()} colSpan={3}>External</th>
                    <th style={cell()} colSpan={3}>Internal</th>
                    <th style={cell()} colSpan={4}>Total</th>
                  </tr>
                  <tr>
                    {["Max", "Scored", "R", "Max", "Scored", "R", "Max", "Scored", "Words", "R"].map((h, i) => (
                      <th key={i} style={cell({ fontWeight: 700 })}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {subjects.map((s) => (
                    <tr key={s.subjectId}>
                      <td style={cell()}>{s.year}</td>
                      <td style={cell({ textAlign: "left" })}>{s.subject}</td>
                      <td style={cell()}>{show(s.theory.max)}</td>
                      <td style={cell()}>{show(s.theory.scored)}</td>
                      <td style={cell()}>{s.theory.result}</td>
                      <td style={cell()}>{show(s.internal.max)}</td>
                      <td style={cell()}>{show(s.internal.scored)}</td>
                      <td style={cell()}>{s.internal.result}</td>
                      <td style={cell()}>{show(s.total.max)}</td>
                      <td style={cell({ fontWeight: 700 })}>{show(s.total.scored)}</td>
                      <td style={cell({ whiteSpace: "nowrap" })}>{s.total.words}</td>
                      <td style={cell({ fontWeight: 700 })}>{s.total.result}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ textAlign: "center", margin: "14px 0 26px", fontSize: "0.85rem" }}>
              ------------------------------ End of Marksheet ------------------------------
            </div>
            {overall && <div style={{ textAlign: "center", fontWeight: 700, marginTop: 8 }}>Result : {overall}</div>}

            <div style={{ display: "flex", justifyContent: "space-between", gap: 20, fontSize: "0.82rem", marginBottom: 28 }}>
              <div>Minimum for pass : 50 percent in External &amp; Internal Assessment separately.</div>
              <div style={{ textAlign: "right" }}>R-Result, P-Pass, F-Fail, A-Absent</div>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginTop: 40, fontSize: "0.85rem" }}>
              <div>
                <div>GGGH&amp;PGI</div>
                <div>Puducherry - 605 001</div>
                <div style={{ marginTop: 10 }}>Date :</div>
              </div>
              <div style={{ textAlign: "center" }}>Seal :</div>
              <div style={{ fontWeight: 700 }}>Controller of Examinations</div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}