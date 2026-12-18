import { Menu } from "lucide-react";

export default function Topbar({ route, onMenuClick }) {
  const HEADERLESS_TYPES = ["dashboard", "academic-master", "student-registration", "internal-marks", "external-marks", "marksheet", "institution-approvals-portal", "student-management"];
  const HEADERLESS_KEYS = ["student-verification"];
  const title = route?.type === "dashboard" ? "Dashboard" : route?.title || "Dashboard";
  if (HEADERLESS_TYPES.includes(route?.type) || HEADERLESS_KEYS.includes(route?.key)) {
    return (
      <button className="icon-btn mobile-menu-btn dashboard-mobile-menu" type="button" onClick={onMenuClick} aria-label="Open menu">
        <Menu size={24} />
      </button>
    );
  }

  return (
    <header className="topbar">
      <div className="topbar-title-row">
        <button className="icon-btn mobile-menu-btn" type="button" onClick={onMenuClick} aria-label="Open menu">
          <Menu size={24} />
        </button>
        <div>
          <p className="eyebrow">EMS Workspace</p>
          <h1>{title}</h1>
        </div>
      </div>
    </header>
  );
}
