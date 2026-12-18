import { useEffect, useMemo, useState } from "react";
import SiteHeader from "../components/SiteHeader.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import * as api from "../api.js";
import SiteFooter from "../components/SiteFooter.jsx";
import Sidebar from "./Sidebar.jsx";
import Topbar from "./Topbar.jsx";
import Dashboard from "./Dashboard.jsx";
import CrudPage from "./CrudPage.jsx";
import AcademicMasterPage from "./AcademicMasterPage.jsx";
import StudentVerificationPage from "./StudentVerificationPage.jsx";
import DepartmentAdminsPage from "./DepartmentAdminsPage.jsx";
import InstitutionAdminsPage from "./InstitutionAdminsPage.jsx";
import StudentRegistrationPage from "./StudentRegistrationPage.jsx";
import StudentManagementPage from "./StudentManagementPage.jsx";
import InternalMarksPage from "./InternalMarksPage.jsx";
import ExternalMarksPage from "./ExternalMarksPage.jsx";
import MarksheetPage from "./MarksheetPage.jsx";
import ExamSchedulePage from "./ExamSchedulePage.jsx";
import InstitutionPortal from "./InstitutionPortal.jsx";
import ApprovalsPage from "./ApprovalsPage.jsx";
import { ROUTES } from "../routes.js";
import { ENTITY_COLUMNS } from "../data.js";


function InstitutionCard({ institutionId, institutionName, username }) {
  const [status, setStatus] = useState(null);
  useEffect(() => {
    if (!institutionId) return;
    api.getInstitution(institutionId).then((i) => setStatus(i?.status)).catch(() => {});
  }, [institutionId]);
  return (
      <div style={{ padding: "12px 32px 20px" }}>
      <section className="board-summary-card">
        <div className="board-summary-head">
          <div>
            <p className="eyebrow">Institution Portal</p>
            <h2>{institutionName}</h2>
            <span>{username}</span>
          </div>
          {status && <StatusBadge status={status} />}
        </div>
      </section>
    </div>
  );
}

export default function AppShell({
  role,
  username,
  institutionId,
  institutionRole,
  institutionName,
  data,
  activeRoute,
  setActiveRoute,
  updateEntity,
  onLogout,
  onBoardSwitch,
  onChangePassword,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dashboardView, setDashboardView] = useState("overview");
  const [dashboardViewCommand, setDashboardViewCommand] = useState(null);
  // Remembers where the user was when a cross-page "add" action (e.g. Add
  // Institute from Academic Master) forced a route switch, so closing that
  // form can send them back instead of stranding them on the new route.
  const [returnRoute, setReturnRoute] = useState(null);

  const [academicTab, setAcademicTab] = useState(null);

  function openAcademicMaster(tab) {
    setAcademicTab({ tab, id: Date.now() });
    setActiveRoute("academic-master");
  }

  // Force the dashboard's inner view back to the overview whenever the app
  // (re)mounts, so login/reload always lands on the dashboard, not a sub-view.
  useEffect(() => {
    setDashboardView("overview");
  }, []);
  const routesForRole = useMemo(
    () =>
      ROUTES.filter(
        (route) =>
          route.roles.includes(role) &&
          (!route.institutionRoles || route.institutionRoles.includes(institutionRole)),
      ),
    [role, institutionRole],
  );
  const currentRoute = routesForRole.find((route) => route.key === activeRoute) || routesForRole[0];
  

  if (!currentRoute) return null;

  function handleNavigate(routeKey, view, add) {
    setAcademicTab(null);
    // If this is an "add" action that's jumping to a different route than
    // where the user currently is, remember the origin so we can return
    // them there once the add form is closed.
    if (add && routeKey !== activeRoute) {
      setReturnRoute(activeRoute);
    }
    setActiveRoute(routeKey);
    if (view) {
      setDashboardView(view);
      setDashboardViewCommand({ view, add, id: Date.now() });
    }
    setSidebarOpen(false);
  }

  function handleReturnNavigate() {
    if (returnRoute) {
      setActiveRoute(returnRoute);
      setReturnRoute(null);
    }
  }

  return (
    <div className="page-with-header">
      <SiteHeader compact role={role} institutionName={institutionName} institutionRole={institutionRole} username={username} onLogout={onLogout} onBoardSwitch={onBoardSwitch} onChangePassword={onChangePassword} />
      <div className="app-shell">
        <Sidebar
          role={role} institutionName={institutionName} institutionRole={institutionRole}
          routes={routesForRole}
          activeRoute={currentRoute.key}
          activeDashboardView={dashboardView}
          onNavigate={handleNavigate}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />
        <main className="main-panel">
          <Topbar
            route={currentRoute}
            onMenuClick={() => setSidebarOpen(true)}
          />
          {role === "Institution" && institutionRole === "Creator" && institutionName && (
            <InstitutionCard institutionId={institutionId} institutionName={institutionName} username={username} />
          )}
          {currentRoute.type === "dashboard" ? (
            <Dashboard
              data={data}
              role={role}
              username={username}
              routes={routesForRole}
              setActiveRoute={setActiveRoute}
              updateEntity={updateEntity}
              dashboardView={dashboardView}
              dashboardViewCommand={dashboardViewCommand}
              onDashboardViewChange={setDashboardView}
              onNavigateBack={handleReturnNavigate}
              onOpenAcademicMaster={openAcademicMaster}
            />
          ) : currentRoute.type === "department-admins" ? (
            <DepartmentAdminsPage username={username} />
          ) : currentRoute.type === "institution-admins" ? (
            <InstitutionAdminsPage username={username} />
          ) : currentRoute.type === "student-registration" ? (
            <StudentRegistrationPage institutionId={institutionId} username={username} />
          ) : currentRoute.type === "student-management" ? (
            <StudentManagementPage institutionId={institutionId} username={username} />
          ) : currentRoute.type === "internal-marks" ? (
            <InternalMarksPage institutionId={institutionId} username={username} />
          ) : currentRoute.type === "exam-schedule" ? (
            <ExamSchedulePage />
          ) : currentRoute.type === "external-marks" ? (
            <ExternalMarksPage role={role} username={username} />
          ) : currentRoute.type === "marksheet" ? (
            <MarksheetPage role={role} />
          ) : currentRoute.type === "institution-approvals-portal" ? (
            <InstitutionPortal institutionId={institutionId} username={username} institutionRole={institutionRole} />
          ) : currentRoute.type === "academic-master" ? (
            <AcademicMasterPage
              initialTab={academicTab?.tab || dashboardView}
              tabCommand={academicTab || dashboardViewCommand}
              onNavigate={handleNavigate}
              username={username}
              role={role}
            />
          ) : currentRoute.type === "approvals" ? (
            <ApprovalsPage role={role} username={username} />
          ) : currentRoute.key === "student-verification" ? (
            <StudentVerificationPage username={username} role={role} onNavigate={handleNavigate} />
          ) : (
            <CrudPage
              route={currentRoute}
              rows={data[currentRoute.entity] || []}
              columns={ENTITY_COLUMNS[currentRoute.entity] || []}
              onChange={(rows) => updateEntity(currentRoute.entity, rows)}
              role={role}
            />
          )}
        </main>
      </div>
      <SiteFooter />
    </div>
  );
}