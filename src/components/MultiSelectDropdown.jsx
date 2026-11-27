import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown } from "lucide-react";

// Dropdown whose list has a tick box on every option, so two or more items
// can be ticked at once. `options` = [{ value, label }], `selected` = [value].
export default function MultiSelectDropdown({
  placeholder = "Select",
  options = [],
  selected = [],
  onChange,
  disabled = false,
  emptyMessage = "No options available",
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const boxRef = useRef(null);
  const listRef = useRef(null);
  const [rect, setRect] = useState(null);

  function openList() {
    if (boxRef.current) setRect(boxRef.current.getBoundingClientRect());
    setOpen((o) => !o);
  }

  useEffect(() => {
    if (!open) return;
    function onDocClick(e) {
      if (boxRef.current?.contains(e.target) || listRef.current?.contains(e.target)) return;
      setOpen(false);
    }
    function onMove(e) {
      if (listRef.current?.contains(e.target)) return;
      setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    window.addEventListener("scroll", onMove, true);
    window.addEventListener("resize", onMove);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      window.removeEventListener("scroll", onMove, true);
      window.removeEventListener("resize", onMove);
    };
  }, [open]);

  const visible = useMemo(
    () =>
      options
        .filter((o) => String(o.label ?? "").toLowerCase().includes(search.trim().toLowerCase()))
        .sort((a, b) => String(a.label ?? "").localeCompare(String(b.label ?? ""), undefined, { sensitivity: "base" })),
    [options, search],
  );

  function toggle(value) {
    onChange(selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value]);
  }

  const summary =
    selected.length === 0 ? placeholder : `${selected.length} selected`;

  return (
    <div ref={boxRef} style={{ position: "relative" }}>
      <button
        type="button"
        disabled={disabled}
        onClick={openList}
        style={{
          width: "100%",
          height: 42,
          padding: "0 12px",
          boxSizing: "border-box",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderRadius: 8,
          border: "1px solid #d1d5db",
          background: disabled ? "var(--soft-gray)" : "#fff",
          cursor: disabled ? "not-allowed" : "pointer",
          fontSize: "1rem",
          color: selected.length ? "var(--ink)" : "var(--muted)",
        }}
      >
        <span>{summary}</span>
        <ChevronDown size={20} />
      </button>
      {open && !disabled && rect && createPortal(
        <div
          ref={listRef}
          style={{
            position: "fixed",
            zIndex: 9999,
            top: rect.bottom + 4,
            left: rect.left,
            width: rect.width,
            background: "#fff",
            border: "1px solid #d1d5db",
            borderRadius: 8,
            boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
            padding: 8,
          }}
        >
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search..."
            style={{ width: "100%", boxSizing: "border-box", padding: "8px 12px", borderRadius: 8, border: "1px solid #d1d5db", marginBottom: 6 }}
          />
          <div style={{ maxHeight: 240, overflowY: "auto" }}>
            {visible.length === 0 && <p style={{ margin: 8, color: "var(--muted)" }}>{emptyMessage}</p>}
            {visible.map((o) => (
              <label
                key={o.value}
                style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 8px", cursor: "pointer", borderRadius: 6 }}
              >
                <input type="checkbox" checked={selected.includes(o.value)} onChange={() => toggle(o.value)} />
                <span>{String(o.label ?? "").toUpperCase()}</span>
              </label>
            ))}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}