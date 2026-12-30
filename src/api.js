// Thin fetch wrappers for the Flask API backing the Institutions / Courses /
// Subjects hierarchy on the BOME/BOEN board dashboard. Everything else in the
// app keeps reading from the mock SEED_DATA - only these endpoints are real.

const BASE_URL = import.meta.env.DEV ? `http://${window.location.hostname}:5001/api` : "/api";

async function request(path, options) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    let message = `Request failed: ${res.status}`;
    try {
      const body = await res.json();
      if (body?.error) message = body.error;
    } catch {
      // ignore non-JSON error bodies
    }
    throw new Error(message);
  }
  return res.json();
}

export function getRegions() {
  return request("/regions");
}

export function getCategories() {
  return request("/categories");
}

export function getYears() {
  return request("/years");
}

export function getExamSems() {
  return request("/exam-sems");
}

export function getCourseCategories() {
  return request("/course-categories");
}

export function getSubjectCategories() {
  return request("/subject-categories");
}

export function getListCourses(includeInactive, includeDeleted = false) {
  const params = new URLSearchParams();
  if (includeInactive) params.set("include_inactive", "1");
  if (includeDeleted) params.set("include_deleted", "1");
  const query = params.toString();
  return request(`/courses${query ? `?${query}` : ""}`);
}

export function getListSubjects(includeInactive) {
  return request(`/subjects${includeInactive ? "?include_inactive=1" : ""}`);
}

export function createMasterSubject(payload) {
  return request("/subjects", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getInstitutions(board) {
  const query = board ? `?board=${encodeURIComponent(board)}` : "";
  return request(`/institutions${query}`);
}

export function getInstitution(id) {
  return request(`/institutions/${id}`);
}

export function createInstitution(payload) {
  return request("/institutions", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function sendInstitutionOtp(email) {
  return request("/institutions/send-otp", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export function updateInstitution(id, payload) {
  return request(`/institutions/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function deleteInstitution(id, actor) {
  return request(`/institutions/${id}`, { method: "DELETE", body: JSON.stringify({ actor }) });
}

export function getCourses(institutionId) {
  return request(`/institutions/${institutionId}/courses`);
}

export function getCoursesByCategory(institutionId) {
  return request(`/institutions/${institutionId}/category-courses`);
}

export function createCourse(institutionId, payload) {
  return request(`/institutions/${institutionId}/courses`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function createMasterCourse(payload) {
  return request("/courses", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateCourse(courseId, payload) {
  return request(`/courses/${courseId}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function deleteCourse(institutionId, courseId) {
  return request(`/institutions/${institutionId}/courses/${courseId}`, { method: "DELETE" });
}

export function getSubjects(courseId) {
  return request(`/courses/${courseId}/subjects`);
}

export function createSubject(courseId, payload) {
  return request(`/courses/${courseId}/subjects`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateSubject(courseSubjectId, payload) {
  return request(`/subjects/${courseSubjectId}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}


export function setInstitutionStatus(id, status, actor) {
  return request(`/institutions/${id}/status`, {
    method: "PUT",
    body: JSON.stringify({ status, actor }),
  });
}

export function setCourseStatus(id, status, actor) {
  return request(`/courses/${id}/status`, {
    method: "PUT",
    body: JSON.stringify({ status, actor }),
  });
}

export function setMasterSubjectStatus(id, status, actor) {
  return request(`/subject-master/${id}/status`, {
    method: "PUT",
    body: JSON.stringify({ status, actor }),
  });
}

export function updateMasterSubject(id, payload) {
  return request(`/subject-master/${id}`, { method: "PUT", body: JSON.stringify(payload) });
}

export function deleteMasterSubject(id, actor) {
  return request(`/subject-master/${id}`, { method: "DELETE", body: JSON.stringify({ actor }) });
}

export function deleteMasterCourse(id, actor) {
  return request(`/course-master/${id}`, { method: "DELETE", body: JSON.stringify({ actor }) });
}

export function deleteSubject(courseSubjectId) {
  return request(`/subjects/${courseSubjectId}`, { method: "DELETE" });
}

export function login(username, password, captchaToken, captchaAnswer) {
  return request("/login", {
    method: "POST",
    body: JSON.stringify({ username, password, captchaToken, captchaAnswer }),
  });
}

export function forgotPassword(username) {
  return request("/forgot-password", {
    method: "POST",
    body: JSON.stringify({ username }),
  });
}

export function changePassword(payload) {
  return request("/change-password", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getDepartmentAdmins() {
  return request("/users");
}

export function createDepartmentAdmin(payload) {
  return request("/users", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function deleteDepartmentAdmin(id) {
  return request(`/users/${id}`, { method: "DELETE" });
}

// --------------------------------------------------------------------------
// Institution-login accounts and the pending-changes approval queue. Not
// wired into any UI yet - see backend/routes/approvals.py for the design.
// --------------------------------------------------------------------------

export function getInstitutionUsers(institutionId) {
  const query = institutionId ? `?institution_id=${institutionId}` : "";
  return request(`/institution-users${query}`);
}

export function createInstitutionUser(payload) {
  return request("/institution-users", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function deleteInstitutionUser(id) {
  return request(`/institution-users/${id}`, { method: "DELETE" });
}

export function getPendingChanges({ institutionId, status } = {}) {
  const params = new URLSearchParams();
  if (institutionId) params.set("institution_id", institutionId);
  if (status) params.set("status", status);
  const query = params.toString() ? `?${params.toString()}` : "";
  return request(`/pending-changes${query}`);
}

export function submitPendingChange(payload) {
  return request("/pending-changes", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updatePendingChange(changeId, payload, actor) {
  return request(`/pending-changes/${changeId}`, {
    method: "PUT",
    body: JSON.stringify({ payload, actor }),
  });
}

export function approvePendingChange(changeId, actor) {
  return request(`/pending-changes/${changeId}/approve`, {
    method: "POST",
    body: JSON.stringify({ actor }),
  });
}

export function rejectPendingChange(changeId, actor, note) {
  return request(`/pending-changes/${changeId}/reject`, {
    method: "POST",
    body: JSON.stringify({ actor, note }),
  });
}

export function deletePendingChange(changeId) {
  return request(`/pending-changes/${changeId}`, { method: "DELETE" });
}

// --------------------------------------------------------------------------
// Students / Marks / Attendance - direct CRUD (used by approved-change
// application server-side; not called from the UI yet).
// --------------------------------------------------------------------------

export function getStudents(institutionId, courseId) {
  const query = courseId ? `?course_id=${courseId}` : "";
  return request(`/institutions/${institutionId}/students${query}`);
}
export function getInstitutionStudents(institutionId) {
  return request(`/institutions/${institutionId}/students`);
}

export function getAllStudents() {
  return request(`/students`);
}

export function createStudentDirect(institutionId, payload) {
  return request(`/institutions/${institutionId}/students`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function sendStudentOtp(email) {
  return request("/students/send-otp", { method: "POST", body: JSON.stringify({ email }) });
}

export function verifyStudentOtp(email, otp) {
  return request("/students/verify-otp", { method: "POST", body: JSON.stringify({ email, otp }) });
}

export function checkStudentDuplicate({ email, mobile, excludeId } = {}) {
  const q = new URLSearchParams();
  if (email) q.set("email", email);
  if (mobile) q.set("mobile", mobile);
  if (excludeId) q.set("excludeId", excludeId);
  return request(`/students/check-duplicate?${q.toString()}`);
}

export function getStudentDocuments(studentId) {
  return request(`/students/${studentId}/documents`);
}

export function uploadStudentDocument(studentId, docType, file) {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("docType", docType);
  return fetch(`${BASE_URL}/students/${studentId}/documents`, {
    method: "POST",
    body: fd,
  }).then((r) => {
    if (!r.ok) return r.json().then((e) => { throw new Error(e.error || "Upload failed"); });
    return r.json();
  });
}

export function uploadStudentPhoto(studentId, file) {
  const fd = new FormData();
  fd.append("photo", file);
  return fetch(`${BASE_URL}/students/${studentId}/photo`, {
    method: "POST",
    body: fd,
  }).then((r) => {
    if (!r.ok) return r.json().then((e) => { throw new Error(e.error || "Upload failed"); });
    return r.json();
  });
}

export function updateStudentDirect(studentId, payload) {
  return request(`/students/${studentId}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function deleteStudent(studentId) {
  return request(`/students/${studentId}`, { method: "DELETE" });
}

export function getExamSchedule(institutionId) {
  return request(`/institutions/${institutionId}/exam-schedule`);
}

export function getExamCategories() {
  return request("/exam-categories");
}

export function getExamSessions() {
  return request("/exam-sessions");
}

export function getStudentMarks(studentId) {
  return request(`/students/${studentId}/marks`);
}

export function createStudentMarks(studentId, payload) {
  return request(`/students/${studentId}/marks`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateStudentMarks(markId, payload) {
  return request(`/marks/${markId}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function deleteStudentMarks(markId) {
  return request(`/marks/${markId}`, { method: "DELETE" });
}

export function getAttendance(studentId) {
  return request(`/students/${studentId}/attendance`);
}

export function createAttendance(studentId, payload) {
  return request(`/students/${studentId}/attendance`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateAttendance(attendanceId, payload) {
  return request(`/attendance/${attendanceId}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function deleteAttendance(attendanceId) {
  return request(`/attendance/${attendanceId}`, { method: "DELETE" });
}

export function getCaptcha() { return request("/captcha"); }
export function submitFeedback(payload) {
  return request("/feedback", { method: "POST", body: JSON.stringify(payload) });
}
export function getFeedback() { return request("/feedback"); }
export function setFeedbackStatus(id, status, actor) {
  return request(`/feedback/${id}/status`, { method: "PUT", body: JSON.stringify({ status, actor }) });
}

export function lookupPincode(pin) {
  return request(`/pincode/${pin}`);
}

export function getExternalMarks({ subjectId, examDate, examTypeId = 2 }) {
  return request(`/external-marks?subjectId=${subjectId}&examTypeId=${examTypeId}&examDate=${encodeURIComponent(examDate)}`);
}
export function saveExternalMarks(payload) {
  return request("/external-marks", { method: "POST", body: JSON.stringify(payload) });
}
export function getMarksheet(regNo, examDate) {
  const q = new URLSearchParams({ regNo });
  if (examDate) q.set("examDate", examDate);
  return request(`/marksheet?${q.toString()}`);
}

export const getExamMonths = () => request("/exam-months");
export const addExamMonth = (payload) => request("/exam-months", { method: "POST", body: JSON.stringify(payload) });
export const deleteExamMonth = (id) => request(`/exam-months/${id}`, { method: "DELETE" });
export const submitAllMarks = (payload) => request("/external-marks/bulk", { method: "POST", body: JSON.stringify(payload) });
export const uploadMarksStudents = (payload) => request("/external-marks/upload", { method: "POST", body: JSON.stringify(payload) });
export const undoUpload = (payload) => request("/external-marks/undo-upload", { method: "POST", body: JSON.stringify(payload) });
export const removeUnsubmitted = (payload) => request("/external-marks/remove-unsubmitted", { method: "POST", body: JSON.stringify(payload) });
export const getArrears = (regNo) => request(`/external-marks/arrears?regNo=${encodeURIComponent(regNo)}`);
export const getArrearStudent = (params) => request(`/external-marks/arrear-student?${new URLSearchParams(params).toString()}`);
export const getArrearStudents = (params) => request(`/external-marks/arrear-students?${new URLSearchParams(params).toString()}`);
export const getArrearList = () => request("/external-marks/arrear-list");
export const submitArrear = (payload) => request("/external-marks/arrear", { method: "POST", body: JSON.stringify(payload) });
export const getMarkUpdates = (items) => request("/external-marks/updates", { method: "POST", body: JSON.stringify({ items }) });
export const mapFromMaster = (payload) => request("/external-marks/map-master", { method: "POST", body: JSON.stringify(payload) });
export const addExamStudent = (payload) => request("/external-marks/add-student", { method: "POST", body: JSON.stringify(payload) });