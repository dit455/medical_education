import { useState, useEffect } from "react";
import * as api from "../api.js";

// Latest (arrear) marks and Pass/Fail result per student + subject, keyed "studentId-subjectId".
export function useMarkUpdates(items) {
  const [map, setMap] = useState({});
  const key = JSON.stringify(items);
  useEffect(() => {
    if (!items.length) { setMap({}); return; }
    api.getMarkUpdates(items).then(setMap).catch(() => setMap({}));
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return map;
}

export const updatedInternalText = (u) => (u?.updatedInternalAbsent ? "Absent" : u?.updatedInternal ?? "-");
export const updatedExternalText = (u) => (u?.updatedExternalAbsent ? "Absent" : u?.updatedExternal ?? "-");

export function ResultText({ value }) {
  if (!value) return "-";
  return <strong style={{ color: value === "Pass" ? "#1e7e34" : "#b00020" }}>{value}</strong>;
}