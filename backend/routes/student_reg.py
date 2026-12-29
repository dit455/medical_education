"""Student Registration (tbl_student_det + tbl_student_enrol) and Internal
Marks Management (tbl_exam_schedule + tbl_student_marks, Internal Assessment
only) for the Institution Portal. Both flows are dispatched through the
existing tbl_pending_changes approval queue - see backend/routes/approvals.py,
which imports apply_create_student_registration and apply_create_internal_marks
from here.
"""

from flask import Blueprint, jsonify, request

from db import get_connection
from utils import actor_from_body
from credentials import institution_initials
from year_rules import year_ids_for
from mailer import send_otp_email
from routes.institutions import OTP_TABLE_SQL, verify_institution_otp
from werkzeug.security import generate_password_hash
import secrets

import os
import uuid
from werkzeug.utils import secure_filename

UPLOAD_ROOT = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads", "student_photos")
ALLOWED_PHOTO_EXT = {".jpg", ".jpeg", ".png", ".webp"}
MAX_PHOTO_KB = 100

DOC_ROOT = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads", "student_docs")
ALLOWED_DOC_EXT = {".pdf", ".jpg", ".jpeg", ".png"}
MAX_DOC_KB = 300
DOC_TYPES = {"tc12", "marksheet12"}
DOC_TABLE_SQL = """
CREATE TABLE IF NOT EXISTS tbl_student_documents (
  doc_id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  doc_type VARCHAR(30) NOT NULL,
  file_path VARCHAR(255) NOT NULL,
  uploaded_date DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_student_doc (student_id, doc_type)
)
"""

student_reg_bp = Blueprint("student_reg", __name__)

INTERNAL_ASSESSMENT_EXAM_TYPE_ID = 1  # tbl_exam_type_master: 1 = Internal Assessment


def _student_row_to_dict(row, current_year_id=None):
    (student_id, reg_no, name, dob, admission_year, father, address, email, mobile,
    gender, photo, region_id, status_, course_id, year_id, inst_id) = row
    return {
        "id": student_id,
        "registerNo": reg_no,
        "name": name,
        "dob": str(dob) if dob else None,
        "admissionYear": str(admission_year) if admission_year else None,
        "fatherName": father,
        "address": address,
        "email": email,
        "mobile": mobile,
        "gender": gender,
        "photo": photo,
        "regionId": region_id,
        "status": status_,
        "courseId": course_id,
        # the Year he is in now = next Year after both semesters of a Year are completed (see year_rules.py)
        "yearId": current_year_id if current_year_id is not None else year_id,
        "institutionId": inst_id,
    }


def _student_dicts(cursor, rows):
    """Student dicts whose yearId is the Year the student is in now."""
    years = year_ids_for(cursor, [(r[0], r[13], r[14]) for r in rows])
    return [_student_row_to_dict(r, years.get(r[0])) for r in rows]


STUDENT_SELECT_SQL = """
    SELECT d.student_id, d.student_reg_no, d.student_name, d.student_dob,
        d.admission_year,
        d.student_father_name, d.student_address, d.student_email,
        d.student_mobile, d.student_gender, d.student_photo, d.region_id, d.status_,
        e.course_id, e.year_id, e.inst_id
    FROM tbl_student_det d
    JOIN tbl_student_enrol e ON e.student_id = d.student_id
"""


def _generate_register_no(cursor, institution_id):
    """<INSTITUTION_INITIALS><4-digit sequence>, sequence counts this
    institution's existing enrolments, so numbers stay unique per institute
    and don't collide with other institutions using the same scheme."""
    cursor.execute("SELECT inst_name FROM tbl_inst_master WHERE inst_id = %s", (institution_id,))
    row = cursor.fetchone()
    inst_name = row[0] if row else "Institution"
    prefix = institution_initials(inst_name)

    # Base the sequence on the highest existing Register No for this prefix,
    # not COUNT(*). COUNT breaks after a delete: removing one student lowers
    # the count, so the next insert reuses a number that already exists.
    cursor.execute(
        "SELECT student_reg_no FROM tbl_student_det WHERE student_reg_no LIKE %s",
        (f"{prefix}%",),
    )
    max_seq = 0
    for (existing_reg,) in cursor.fetchall():
        tail = str(existing_reg)[len(prefix):]
        if tail.isdigit():
            max_seq = max(max_seq, int(tail))

    next_seq = max_seq + 1
    reg_candidate = f"{prefix}{str(next_seq).zfill(4)}"

    # Guard against any lingering duplicate before returning.
    while True:
        cursor.execute(
            "SELECT 1 FROM tbl_student_det WHERE student_reg_no = %s LIMIT 1",
            (reg_candidate,),
        )
        if cursor.fetchone() is None:
            break
        next_seq += 1
        reg_candidate = f"{prefix}{str(next_seq).zfill(4)}"

    return reg_candidate


def apply_create_student_registration(cursor, institution_id, payload, actor="system"):
    """Step 1 (tbl_student_det) + Step 2 (tbl_student_enrol), inserted
    together so a registration is never left half-created. The Register No
    is generated here automatically, per institution - the Creator never
    types one."""
    reg_no = _generate_register_no(cursor, institution_id)

    cursor.execute(
        """
        INSERT INTO tbl_student_det
        (student_reg_no, student_name, student_dob, admission_year, student_father_name,
        student_address, student_email, student_mobile, student_gender, region_id,
        student_other_state, created_by, created_date, status_)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, NOW(), 'Active')
        """,
        (
            reg_no, payload.get("studentName"), payload.get("studentDob"),
            payload.get("admissionYear") or None,
            payload.get("studentFatherName"), payload.get("studentAddress"),
            payload.get("studentEmail"), payload.get("studentMobile"),
            payload.get("studentGender"), payload.get("regionId"),
            payload.get("otherState"),
            actor,
        ),
    )
    student_id = cursor.lastrowid

    cursor.execute(
        """
        INSERT INTO tbl_student_enrol
            (student_id, inst_id, course_id, year_id, student_reg_no,
             created_by, created_date, status_)
        VALUES (%s, %s, %s, %s, %s, %s, NOW(), 'Active')
        """,
        (student_id, institution_id, payload.get("courseId"), payload.get("yearId"),
         reg_no, actor),
    )

    cursor.execute(STUDENT_SELECT_SQL + " WHERE d.student_id = %s", (student_id,))
    return _student_dicts(cursor, [cursor.fetchone()])[0]



def _normalize_exam_date(value):
    """The UI now sends a month/year label like 'August 2026' or 'Feb-March 2026'.
    Convert it to a real first-of-month DATE (YYYY-MM-01) so it fits the DATE
    column. Falls back to the raw value if it already looks like a date."""
    if not value:
        return value
    import re
    from datetime import datetime
    text = str(value).strip()
    if re.match(r"^\d{4}-\d{2}-\d{2}$", text):
        return text
    months = {m.lower(): i for i, m in enumerate(
        ["January","February","March","April","May","June","July",
         "August","September","October","November","December"], start=1)}
    abbr = {m[:3].lower(): i for m, i in
            {k.capitalize(): v for k, v in months.items()}.items()}
    year_match = re.search(r"(\d{4})", text)
    year = year_match.group(1) if year_match else str(datetime.now().year)
    # first month token found in the string
    first_month = None
    for token in re.split(r"[^A-Za-z]+", text):
        t = token.lower()
        if t in months:
            first_month = months[t]; break
        if t in abbr:
            first_month = abbr[t]; break
    if not first_month:
        return value
    return f"{year}-{first_month:02d}-01"


def _resolve_subject_id(cursor, payload):
    """Resolve the UI's course-subject mapping ID to its master subject ID."""
    cursor.execute(
        """
        SELECT subject_id FROM tbl_course_subject_map
        WHERE course_subject_id = %s AND course_id = %s AND year_id = %s AND sem_id = %s
          AND COALESCE(status_, 1) <> 2
        """,
        (
            payload.get("subjectId"), payload.get("courseId"), payload.get("yearId"),
            payload.get("semId"),
        ),
    )
    row = cursor.fetchone()
    if row is None:
        raise ValueError("The selected subject is not configured for this course, year, and semester.")
    return row[0]


def _find_or_create_exam_schedule(cursor, payload, actor, subject_id=None):
    """Reuses an existing schedule row for this exact
    course/subject/year/sem/session/category/date combination, or creates
    one - so repeated marks entry for the same exam doesn't spawn duplicate
    schedule rows."""
    payload = {**payload, "examDate": _normalize_exam_date(payload.get("examDate"))}
    subject_id = subject_id if subject_id is not None else _resolve_subject_id(cursor, payload)
    cursor.execute(
        """
        SELECT exam_sch_id FROM tbl_exam_schedule
        WHERE course_id = %s AND subject_id = %s AND year_id = %s AND sem_id = %s
          AND exam_session_id <=> %s AND exam_cat_id <=> %s AND exam_date <=> %s
        """,
        (
            payload.get("courseId"), subject_id, payload.get("yearId"),
            payload.get("semId"), payload.get("examSessionId"), payload.get("examCatId"),
            payload.get("examDate"),
        ),
    )
    existing = cursor.fetchone()
    if existing:
        return existing[0]

    cursor.execute(
        """
        INSERT INTO tbl_exam_schedule
            (course_id, subject_id, year_id, sem_id, exam_date, exam_session_id,
             exam_cat_id, created_by, created_date, status_)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, NOW(), 'Active')
        """,
        (
            payload.get("courseId"), subject_id, payload.get("yearId"),
            payload.get("semId"), payload.get("examDate"), payload.get("examSessionId"),
            payload.get("examCatId"), actor,
        ),
    )
    return cursor.lastrowid


def apply_create_internal_marks(cursor, payload, actor="system"):
    """Ensures the exam schedule exists for this course/subject/year/sem/
    session/category/date, then records the student's Internal Assessment
    marks against it. exam_type_id is always forced to Internal regardless
    of what the caller sends, so External/Theory can never be written
    through this path."""
    payload = {**payload, "examDate": _normalize_exam_date(payload.get("examDate"))}
    subject_id = _resolve_subject_id(cursor, payload)
    _find_or_create_exam_schedule(cursor, payload, actor, subject_id)

    # Link the student's scored marks to the subject's max / pass marks setup.
    cursor.execute(
        """
        SELECT exam_marks_id FROM tbl_exam_marks_master
        WHERE course_subject_id = %s AND exam_type_id = %s
        LIMIT 1
        """,
        (payload.get("subjectId"), INTERNAL_ASSESSMENT_EXAM_TYPE_ID),
    )
    setup = cursor.fetchone()
    exam_marks_id = setup[0] if setup else None

    # replace the blank row created by Excel upload (one row per student + subject + exam)
    # a rewrite keeps the earlier marks (only the blank row goes), so old and new are both on record
    # decided here too (not only by the screen's flag): was this student added by Reg No for this exam?
    rewrite = bool(payload.get("isRewrite"))
    cursor.execute("SHOW TABLES LIKE 'tbl_exam_added_student'")
    if cursor.fetchone():
        cursor.execute("SELECT 1 FROM tbl_exam_added_student WHERE student_id=%s AND subject_id=%s AND exam_date=%s LIMIT 1",
                       (payload.get("studentId"), payload.get("subjectId"), payload.get("examDate")))
        rewrite = bool(cursor.fetchone()) or rewrite
    keep_old = " AND total_marks IS NULL" if rewrite else ""
    cursor.execute(
        "DELETE FROM tbl_student_marks WHERE student_id = %s AND subject_id = %s AND exam_type_id = %s AND exam_date = %s" + keep_old,
        (payload.get("studentId"), payload.get("subjectId"), INTERNAL_ASSESSMENT_EXAM_TYPE_ID, payload.get("examDate")),
    )

    cursor.execute(
        """
        INSERT INTO tbl_student_marks
            (student_id, subject_id, exam_type_id, exam_cat_id, marks_obtain,
             total_marks, exam_date, created_by, created_date, status_, exam_marks_id)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, NOW(), 'Active', %s)
        """,
        (
            payload.get("studentId"), subject_id,
            INTERNAL_ASSESSMENT_EXAM_TYPE_ID, payload.get("examCatId"),
            payload.get("scoredMarks"), payload.get("totalMarks"),
            payload.get("examDate"), actor, exam_marks_id,
        ),
    )
    mark_id = cursor.lastrowid
    cursor.execute(
        "SELECT student_marks_id, student_id, subject_id, exam_type_id, marks_obtain, "
        "total_marks, exam_date, status_ FROM tbl_student_marks WHERE student_marks_id = %s",
        (mark_id,),
    )
    row = cursor.fetchone()
    return {
        "id": row[0], "studentId": row[1], "subjectId": row[2], "examTypeId": row[3],
        "marksObtain": float(row[4]) if row[4] is not None else None,
        "totalMarks": float(row[5]) if row[5] is not None else None,
        "examDate": str(row[6]) if row[6] else None, "status": row[7],
    }


@student_reg_bp.route("/api/institutions/<int:institution_id>/students", methods=["GET"])
def get_students_for_institution(institution_id):
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(STUDENT_SELECT_SQL + " WHERE e.inst_id = %s", (institution_id,))
        rows = cursor.fetchall()
        out = _student_dicts(cursor, rows)
        cursor.close()
        return jsonify(out)
    finally:
        conn.close()


@student_reg_bp.route("/api/students", methods=["GET"])
def get_all_students():
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(STUDENT_SELECT_SQL)
        rows = cursor.fetchall()
        out = _student_dicts(cursor, rows)
        cursor.close()
        return jsonify(out)
    finally:
        conn.close()


@student_reg_bp.route("/api/exam-categories", methods=["GET"])
def get_exam_categories():
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT exam_cat_id, exam_cat_desc FROM tbl_exam_category_master WHERE status_ = 1 ORDER BY exam_cat_id"
        )
        rows = cursor.fetchall()
        cursor.close()
        return jsonify([{"id": r[0], "name": r[1]} for r in rows])
    finally:
        conn.close()


@student_reg_bp.route("/api/exam-sessions", methods=["GET"])
def get_exam_sessions():
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT exam_session_id, exam_session_desc FROM tbl_exam_session_master WHERE status_ = 1 ORDER BY exam_session_id"
        )
        rows = cursor.fetchall()
        cursor.close()
        return jsonify([{"id": r[0], "name": r[1]} for r in rows])
    finally:
        conn.close()


def _find_duplicate_contact(cursor, email, mobile, exclude_id=None):
    """Returns (email_taken, mobile_taken) for tbl_student_det."""
    email = (email or "").strip().lower()
    mobile = (mobile or "").strip()
    email_taken = mobile_taken = False
    if email:
        cursor.execute(
            "SELECT 1 FROM tbl_student_det WHERE LOWER(TRIM(student_email)) = %s "
            "AND (%s IS NULL OR student_id <> %s) LIMIT 1",
            (email, exclude_id, exclude_id),
        )
        email_taken = cursor.fetchone() is not None
    if mobile:
        cursor.execute(
            "SELECT 1 FROM tbl_student_det WHERE TRIM(student_mobile) = %s "
            "AND (%s IS NULL OR student_id <> %s) LIMIT 1",
            (mobile, exclude_id, exclude_id),
        )
        mobile_taken = cursor.fetchone() is not None
    return email_taken, mobile_taken


@student_reg_bp.route("/api/students/check-duplicate", methods=["GET"])
def check_student_duplicate():
    conn = get_connection()
    try:
        cursor = conn.cursor()
        exclude_id = request.args.get("excludeId", type=int)
        email_taken, mobile_taken = _find_duplicate_contact(
            cursor, request.args.get("email"), request.args.get("mobile"), exclude_id
        )
        cursor.close()
        return jsonify({"emailTaken": email_taken, "mobileTaken": mobile_taken})
    finally:
        conn.close()


@student_reg_bp.route("/api/students/send-otp", methods=["POST"])
def send_student_otp():
    body = request.get_json(force=True) or {}
    email = (body.get("email") or "").strip().lower()
    if not email or "@" not in email:
        return jsonify({"error": "Enter a valid email address."}), 400

    conn = get_connection()
    try:
        cursor = conn.cursor()
        email_taken, _ = _find_duplicate_contact(cursor, email, None)
        if email_taken:
            cursor.close()
            return jsonify({"error": "A student with this email is already registered."}), 409
        otp = f"{secrets.randbelow(1000000):06d}"
        cursor.execute(OTP_TABLE_SQL)
        cursor.execute(
            "REPLACE INTO tbl_email_otp (email, otp_hash, expires_at, attempts) "
            "VALUES (%s, %s, NOW() + INTERVAL 10 MINUTE, 0)",
            (email, generate_password_hash(otp)),
        )
        conn.commit()
        cursor.close()
    finally:
        conn.close()

    if not send_otp_email(email, otp, purpose="student"):
        return jsonify({"error": "Could not send OTP to this email. Check the address."}), 400
    return jsonify({"message": "OTP sent"})


@student_reg_bp.route("/api/students/verify-otp", methods=["POST"])
def verify_student_otp():
    body = request.get_json(force=True) or {}
    conn = get_connection()
    try:
        cursor = conn.cursor()
        error = verify_institution_otp(cursor, body.get("email"), body.get("otp"))
        conn.commit()
        cursor.close()
        if error:
            return jsonify({"error": error}), 400
        return jsonify({"verified": True})
    finally:
        conn.close()


@student_reg_bp.route("/api/institutions/<int:institution_id>/students", methods=["POST"])
def create_student_direct(institution_id):
    """Student Registration is created directly here - it does NOT go
    through the approval queue. Only Internal Marks entries require
    Approver review. The student becomes immediately selectable in
    Internal Marks Management once this commits."""
    body = request.get_json(force=True) or {}
    actor = actor_from_body(body)
    conn = get_connection()
    try:
        cursor = conn.cursor()
        email_taken, mobile_taken = _find_duplicate_contact(
            cursor, body.get("studentEmail"), body.get("studentMobile")
        )
        if email_taken or mobile_taken:
            cursor.close()
            which = "email" if email_taken else "mobile number"
            return jsonify({"error": f"A student with this {which} is already registered."}), 409
        result = apply_create_student_registration(cursor, institution_id, body, actor)
        conn.commit()
        cursor.close()
        return jsonify(result), 201
    except Exception as exc:
        conn.rollback()
        return jsonify({"error": f"Could not register this student: {exc}"}), 400
    finally:
        conn.close()


def apply_update_student_registration(cursor, student_id, payload, actor="system"):
    """Updates tbl_student_det + tbl_student_enrol for a direct (non-approval)
    edit of a registered student. Mirrors apply_create_student_registration's
    payload shape."""
    cursor.execute(
        """
        UPDATE tbl_student_det
            SET student_name = COALESCE(%s, student_name),
            student_dob = COALESCE(%s, student_dob),
            admission_year = COALESCE(%s, admission_year),
            student_father_name = COALESCE(%s, student_father_name),
            student_address = COALESCE(%s, student_address),
            student_email = COALESCE(%s, student_email),
            student_mobile = COALESCE(%s, student_mobile),
            student_gender = COALESCE(%s, student_gender),
            region_id = COALESCE(%s, region_id),
            status_ = COALESCE(%s, status_)
        WHERE student_id = %s
        """,
        (
            payload.get("studentName"), payload.get("studentDob"),
            payload.get("admissionYear"),
            payload.get("studentFatherName"), payload.get("studentAddress"),
            payload.get("studentEmail"), payload.get("studentMobile"),
            payload.get("studentGender"), payload.get("regionId"),
            payload.get("status"),
            student_id,
        ),
    )
    cursor.execute(
        """
        UPDATE tbl_student_enrol
        SET course_id = COALESCE(%s, course_id),
        year_id = COALESCE(%s, year_id)
        WHERE student_id = %s
        """,
        (payload.get("courseId"), payload.get("yearId"), student_id),
    )
    cursor.execute(STUDENT_SELECT_SQL + " WHERE d.student_id = %s", (student_id,))
    row = cursor.fetchone()
    if row is None:
        raise ValueError("student not found")
    return _student_dicts(cursor, [row])[0]


@student_reg_bp.route("/api/students/<int:student_id>", methods=["PUT"])
def update_student_direct(student_id):
    """Direct edit of a registered student - no approval queue involved."""
    body = request.get_json(force=True) or {}
    actor = actor_from_body(body)
    conn = get_connection()
    try:
        cursor = conn.cursor()
        body = {k: (None if v == "" else v) for k, v in body.items()}
        email_taken, mobile_taken = _find_duplicate_contact(
            cursor, body.get("studentEmail"), body.get("studentMobile"), student_id
        )
        if email_taken or mobile_taken:
            cursor.close()
            which = "email" if email_taken else "mobile number"
            return jsonify({"error": f"Another student already uses this {which}."}), 409
        result = apply_update_student_registration(cursor, student_id, body, actor)
        conn.commit()
        cursor.close()
        return jsonify(result)
    except ValueError as exc:
        conn.rollback()
        return jsonify({"error": str(exc)}), 404
    except Exception as exc:
        conn.rollback()
        return jsonify({"error": f"Could not update this student: {exc}"}), 400
    finally:
        conn.close()


@student_reg_bp.route("/api/students/<int:student_id>", methods=["DELETE"])
def delete_student(student_id):
    """Cascades: marks -> enrolment -> student record."""
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM tbl_student_marks WHERE student_id = %s", (student_id,))
        cursor.execute("DELETE FROM tbl_student_enrol WHERE student_id = %s", (student_id,))
        cursor.execute("DELETE FROM tbl_student_det WHERE student_id = %s", (student_id,))
        conn.commit()
        cursor.close()
        return jsonify({"ok": True})
    finally:
        conn.close()

def _student_file_name(cursor, student_id, suffix, ext, folder, table, column):
    """<STUDENT_NAME>_<suffix>.<ext>. If another student with the same name already
    owns that file name, the student id is added so files never overwrite each other."""
    cursor.execute("SELECT student_name FROM tbl_student_det WHERE student_id = %s", (student_id,))
    row = cursor.fetchone()
    base = secure_filename((row[0] if row else "") or "") or f"student_{student_id}"
    fname = f"{base}_{suffix}{ext}"
    cursor.execute(
        f"SELECT 1 FROM {table} WHERE {column} = %s AND student_id <> %s LIMIT 1",
        (f"{folder}/{fname}", student_id),
    )
    if cursor.fetchone():
        fname = f"{base}_{student_id}_{suffix}{ext}"
    return fname


@student_reg_bp.route("/api/students/<int:student_id>/photo", methods=["POST"])
def upload_student_photo(student_id):
    if "photo" not in request.files:
        return jsonify({"error": "No photo file provided"}), 400
    file = request.files["photo"]
    if not file or not file.filename:
        return jsonify({"error": "Empty photo"}), 400

    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in ALLOWED_PHOTO_EXT:
        return jsonify({"error": "Only JPG, PNG or WEBP images are allowed"}), 400

    file.seek(0, os.SEEK_END)
    size = file.tell()
    file.seek(0)
    if size > MAX_PHOTO_KB * 1024:
        return jsonify({"error": f"Photo must not exceed {MAX_PHOTO_KB} KB"}), 400

    os.makedirs(UPLOAD_ROOT, exist_ok=True)
    conn = get_connection()
    try:
        cursor = conn.cursor()
        fname = _student_file_name(cursor, student_id, "photo", ext,
                                   "student_photos", "tbl_student_det", "student_photo")
        rel_path = f"student_photos/{fname}"

        cursor.execute("SELECT student_photo FROM tbl_student_det WHERE student_id = %s", (student_id,))
        old = cursor.fetchone()

        file.save(os.path.join(UPLOAD_ROOT, fname))
        cursor.execute(
            "UPDATE tbl_student_det SET student_photo = %s WHERE student_id = %s",
            (rel_path, student_id),
        )
        conn.commit()
        cursor.close()

        # remove the previous photo file if it had a different name
        if old and old[0] and old[0] != rel_path:
            old_file = os.path.join(os.path.dirname(UPLOAD_ROOT), old[0])
            if os.path.isfile(old_file):
                os.remove(old_file)
    finally:
        conn.close()
    return jsonify({"ok": True, "photo": rel_path})


@student_reg_bp.route("/api/students/<int:student_id>/documents", methods=["POST"])
def upload_student_document(student_id):
    doc_type = request.form.get("docType", "")
    if doc_type not in DOC_TYPES:
        return jsonify({"error": "Invalid document type"}), 400
    file = request.files.get("file")
    if not file or not file.filename:
        return jsonify({"error": "No file provided"}), 400

    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in ALLOWED_DOC_EXT:
        return jsonify({"error": "Only PDF, JPG or PNG files are allowed"}), 400

    file.seek(0, os.SEEK_END)
    size = file.tell()
    file.seek(0)
    if size > MAX_DOC_KB * 1024:
       return jsonify({"error": f"File must not exceed {MAX_DOC_KB} KB"}), 400

    os.makedirs(DOC_ROOT, exist_ok=True)
    suffix = {"tc12": "12th_TC", "marksheet12": "marksheet"}[doc_type]

    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(DOC_TABLE_SQL)
        fname = _student_file_name(cursor, student_id, suffix, ext,
                                   "student_docs", "tbl_student_documents", "file_path")
        rel_path = f"student_docs/{fname}"
        file.save(os.path.join(DOC_ROOT, fname))
        cursor.execute(
            "INSERT INTO tbl_student_documents (student_id, doc_type, file_path) "
            "VALUES (%s, %s, %s) "
            "ON DUPLICATE KEY UPDATE file_path = VALUES(file_path), uploaded_date = NOW()",
            (student_id, doc_type, rel_path),
        )
        conn.commit()
        cursor.close()
    finally:
        conn.close()
    return jsonify({"ok": True, "path": rel_path})


@student_reg_bp.route("/api/students/<int:student_id>/documents", methods=["GET"])
def list_student_documents(student_id):
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(DOC_TABLE_SQL)
        cursor.execute(
            "SELECT doc_type, file_path FROM tbl_student_documents WHERE student_id = %s",
            (student_id,),
        )
        rows = cursor.fetchall()
        cursor.close()
    finally:
        conn.close()
    return jsonify([{"docType": r[0], "path": r[1]} for r in rows])

@student_reg_bp.route("/api/uploads/<path:subpath>", methods=["GET"])
def serve_upload(subpath):
    from flask import send_from_directory
    base = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads")
    return send_from_directory(base, subpath)