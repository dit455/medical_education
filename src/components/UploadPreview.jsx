import { useState, useEffect } from "react";
import { X } from "lucide-react";

// Remembers what Excel uploads changed (per exam selection) so they can be reverted.
export function useUploadUndo(key) {
  const read = () => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
  const [undo, setUndo] = useState(null);
  useEffect(() => { setUndo(read()); }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const clear = () => { try { localStorage.removeItem(key); } catch {} setUndo(null); };
  const add = (next) => {
    const old = read() || { students: [], created: [], updated: [] };
    const all = {
      students: [...old.students, ...next.students],
      created: [...old.created, ...next.created],
      updated: [...old.updated, ...next.updated],
    };
    try { localStorage.setItem(key, JSON.stringify(all)); } catch {}
    setUndo(all);
  };
  return [undo, add, clear];
}

export default function UploadPreview({ rows, busy, onConfirm, onCancel }) {
  const columns = Object.keys(rows[0]);
  return (
    <div className="modal-backdrop" role="presentation" style={{ zIndex: 2500 }}>
      <section className="modal" role="dialog" aria-modal="true" aria-label="Check students before upload"
        style={{ width: "min(900px, 94vw)", maxHeight: "88vh", overflow: "auto" }}>
        <div className="modal-heading">
          <div><p className="eyebrow">Check before upload</p><h3>Are you sure you want to upload these {rows.length} students?</h3></div>
          <button className="icon-btn" onClick={onCancel} aria-label="Close"><X size={24} /></button>
        </div>
        <div className="table-wrap" style={{ maxHeight: "50vh", overflow: "auto" }}>
          <table>
            <thead><tr><th>Sl.No</th>{columns.map((c) => <th key={c}>{c}</th>)}</tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}><td>{i + 1}</td>{columns.map((c) => <td key={c} data-label={c}>{String(r[c] ?? "")}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, marginTop: 16 }}>
          <button type="button" className="secondary-btn" onClick={onCancel}>Cancel</button>
          <button type="button" className="primary-btn" style={{ width: "auto" }} disabled={busy} onClick={onConfirm}>Yes, upload</button>
        </div>
      </section>
    </div>
  );
}