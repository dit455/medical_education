import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  BadgeCheck,
  BookOpen,
  Building2,
  CalendarCheck,
  ChevronDown,
  CircleCheck,
  FileCheck2,
  FileText,
  LayoutDashboard,
  Layers,
  Settings,
  UserCheck,
  Users,
  MessageSquare,
  X,
} from "lucide-react";
import { BOARD_ROLES } from "../data.js";

const BOARD_MENU = [
  {
    label: "Academic Master",
    items: [
      { label: "Institution Master", icon: Building2, routeKey: "academic-master", view: "institutions" },
      { label: "Course Master", icon: Layers, routeKey: "academic-master", view: "courses" },
      { label: "Subject Master", icon: BookOpen, routeKey: "academic-master", view: "subjects" },
    ],
  },
  {
    label: "Academic Mapping",
    items: [
      { label: "Course-Subject Mapping", icon: BookOpen, routeKey: "dashboard", view: "course-subject" },
      { label: "Institution-Course Mapping", icon: Building2, routeKey: "dashboard", view: "inst-course" },
    ],
  },
  {
    label: "Examination",
    items: [
      { label: "Exam Schedule", icon: BadgeCheck, routeKey: "exam-schedule" },
      { label: "External Marks Management", icon: BadgeCheck, routeKey: "external-marks" },
      { label: "Marksheet", icon: FileText, routeKey: "marksheet" },
      //{ label: "Exam Schedule", icon: CalendarCheck, routeKey: "schedule-approval" },
      //{ label: "Subject Marks", icon: BadgeCheck, routeKey: "subject-marks" },
    ],
  },
  {
    label: "Approval Center",
    items: [
      { label: "Registered Students", icon: UserCheck, routeKey: "student-verification" },
      //{ label: "Marks Approval", icon: CircleCheck, routeKey: "marks-approval" },
      //{ label: "Marksheet Approval", icon: FileCheck2, routeKey: "marksheet-approval" },
    ],
  },
  /*{
    label: "Reports",
    items: [{ label: "MIS Reports", icon: FileText, routeKey: "reports" }],
  },*/
  {
    label: "Administration",
    items: [
      { label: "Users", icon: Users, routeKey: "users" },
      { label: "Settings", icon: Settings, routeKey: "features" },
    ],
  },
];

const SUPER_ADMIN_MENU = [
  {
    label: "Administration",
    items: [
      { label: "Users", icon: Users, routeKey: "users" },
      { label: "Department Admins", icon: UserCheck, routeKey: "department-admins" },
      // { label: "Institution Accounts", icon: Building2, routeKey: "institution-admins" },
      { label: "User Roles", icon: FileCheck2, routeKey: "roles" },
      { label: "User Mapping", icon: Layers, routeKey: "mappings" },
      { label: "Settings", icon: Settings, routeKey: "features" },
    ],
  },
  { label: "Academic Master", items: [{ label: "Master Data", icon: BookOpen, routeKey: "masters" }] },
  { label: "Reports", items: [{ label: "MIS Reports", icon: FileText, routeKey: "reports" }] },
];

function fallbackMenu(routes) {
  return [
    {
      label: "Modules",
      items: routes
        .filter((route) => !route.hidden)
        .map((route) => ({
          label: route.label,
          icon: route.icon,
          routeKey: route.key,
        })),
    },
  ];
}

function buildMenu(routes, role) {
  const allowedKeys = new Set(routes.map((route) => route.key));
  const source = BOARD_ROLES.includes(role) ? BOARD_MENU : role === "Super Admin" ? SUPER_ADMIN_MENU : fallbackMenu(routes);
  return source
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => allowedKeys.has(item.routeKey) || (item.routeKey === "dashboard" && allowedKeys.has("dashboard"))),
    }))
    .filter((group) => group.items.length > 0);
}

function getActiveGroup(menuGroups, activeRoute, activeDashboardView) {
  return menuGroups.find((group) =>
    group.items.some((item) => {
      if (item.routeKey !== activeRoute) return false;
      if (item.view) return activeDashboardView === item.view;
      return true;
    }),
  )?.label;
}

function getDefaultOpenGroups(menuGroups, activeRoute, activeDashboardView) {
  const activeGroup = getActiveGroup(menuGroups, activeRoute, activeDashboardView);
  const fallbackGroup = menuGroups[0]?.label;
  return new Set(activeGroup ? [activeGroup] : fallbackGroup ? [fallbackGroup] : []);
}


const BOARD_NAMES = {
  BOME: "Board of Medical Education",
  BOEN: "Board of Examinations in Nursing",
};

export default function Sidebar({ role, institutionName, institutionRole, routes, activeRoute, activeDashboardView, onNavigate, isOpen, onClose }) {
  const menuGroups = useMemo(() => buildMenu(routes, role), [routes, role]);
  const [openGroups, setOpenGroups] = useState(() =>
    getDefaultOpenGroups(menuGroups, activeRoute, activeDashboardView),
  );

  useEffect(() => {
    setOpenGroups(getDefaultOpenGroups(menuGroups, activeRoute, activeDashboardView));
  }, [menuGroups, activeRoute, activeDashboardView]);

  function toggleGroup(label) {
    setOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(label)) next.delete(label);
      else next.add(label);
      return next;
    });
  }

  function isActive(item) {
    if (item.routeKey !== activeRoute) return false;
    if (item.view) return activeDashboardView === item.view;
    return true;
  }

  return (
    <>
      <button className={isOpen ? "sidebar-backdrop open" : "sidebar-backdrop"} type="button" onClick={onClose} aria-label="Close menu" />
      <aside className={isOpen ? "sidebar open" : "sidebar"}>
        <div className="brand">
          <div className="brand-mark">
            <Activity size={24} />
          </div>
          <div>
            <strong>EMS</strong>
            <span>{BOARD_NAMES[role] ? role : "BOME & BOEN"}</span>
            {BOARD_NAMES[role] ? <small className="brand-board">{BOARD_NAMES[role]}</small> : null}
          </div>
          <button className="icon-btn sidebar-close" type="button" onClick={onClose} aria-label="Close menu">
            <X size={24} />
          </button>
        </div>
        <nav className="nav-list" aria-label="Role modules">
          {menuGroups.map((group) => {
            const isOpenGroup = openGroups.has(group.label);
            return (
              <section className="nav-group" key={group.label}>
                <button className="nav-group-toggle" type="button" onClick={() => toggleGroup(group.label)}>
                  <span>{group.label}</span>
                  <ChevronDown size={24} className={isOpenGroup ? "open" : ""} />
                </button>
                {isOpenGroup && (
                  <div className="nav-group-items">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={`${group.label}-${item.label}`}
                          className={isActive(item) ? "nav-item active" : "nav-item"}
                          onClick={() => onNavigate(item.routeKey, item.view)}
                        >
                          <Icon size={24} />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </nav>
      </aside>
    </>
  );
}