"""External Marks Management (Department side - BOME / BOEN).

The Department enters External Assessment marks directly. Unlike Internal
Marks (Institution -> Approver queue) nothing goes through tbl_pending_changes:
a Submit writes tbl_exam_schedule + tbl_student_marks straight away.

Rows are selected by the course-subject mapping used by the UI and store the
corresponding master subject ID in tbl_student_marks.subject_id. The
exam_marks_id links the mark to that mapping's setup. Total / Pass marks are
always read server-side from the subject's External division (tbl_subject_marks),
never trusted from the client.
"""

import json
from datetime import date

from flask import Blueprint, jsonify, request

from db import get_connection
from utils import actor_from_body
from year_rules import year_ids_for, not_promoted_reasons
from routes.student_reg import _find_or_create_exam_schedule, _normalize_exam_date

external_marks_bp = Blueprint("external_marks", __name__)

EXTERNAL_ASSESSMENT_EXAM_TYPE_ID = 2  # tbl_exam_type_master: 2 = External Assessment


def _master(cursor, course_subject_id):
    """The screens send the course-subject mapping ID; tbl_student_marks.subject_id holds the
    master subject ID (foreign key to tbl_subject_master), so translate before saving / reading."""
    cursor.execute("SELECT subject_id FROM tbl_course_subject_map WHERE course_subject_id=%s", (course_subject_id,))
    row = cursor.fetchone()
    return row[0] if row else course_subject_id


def _external_division(cursor, course_subject_id):
    cursor.execute(
        """
        SELECT max_marks, pass_marks FROM tbl_subject_marks
        WHERE course_subject_id = %s AND exam_type_id = %s
        LIMIT 1
        """,
        (course_subject_id, EXTERNAL_ASSESSMENT_EXAM_TYPE_ID),
    )
    return cursor.fetchone()


@external_marks_bp.route("/api/external-marks", methods=["GET"])
def get_external_marks():
    """Already-submitted External marks for one subject + exam month, so the UI
    can show those students' rows locked. Query: subjectId, examDate."""
    subject_id = request.args.get("subjectId", type=int)
    exam_type_id = request.args.get("examTypeId", default=EXTERNAL_ASSESSMENT_EXAM_TYPE_ID, type=int)
    if exam_type_id not in (1, 2):
        return jsonify([])
    exam_date = _normalize_exam_date(request.args.get("examDate"))
    if not subject_id or not exam_date:
        return jsonify([])

    conn = get_connection()
    try:
        cursor = conn.cursor()
        subject_id = _master(cursor, subject_id)
        cursor.execute(
            """
            SELECT student_marks_id, student_id, marks_obtain, total_marks
            FROM tbl_student_marks
            WHERE subject_id = %s AND exam_type_id = %s AND exam_date = %s
            ORDER BY student_marks_id
            """,
            (subject_id, exam_type_id, exam_date),
        )
        rows = cursor.fetchall()
        if exam_type_id == 1:
            # a blank row (made by Upload from Master) is ignored once the student has approved marks
            scored = {r[1] for r in rows if r[3] is not None}
            rows = [r for r in rows if r[3] is not None or r[1] not in scored]
        _ensure_added_table(cursor)
        reopened = {r[1] for r in rows if exam_type_id == 2 and _reopened(cursor, r[1], subject_id, exam_date)}
        cursor.close()
        return jsonify([
            {
                "id": r[0],
                "studentId": r[1],
                "scoredMarks": float(r[2]) if r[2] is not None else None,
                "totalMarks": float(r[3]) if r[3] is not None else None,
                # a submitted row with no marks means the student was Absent
                "isAbsent": r[2] is None,
                # a rewrite student with new Internal marks: External has to be entered again
                "reopened": r[1] in reopened,
            }
            for r in rows
        ])
    finally:
        conn.close()


@external_marks_bp.route("/api/external-marks", methods=["POST"])
def create_external_marks():
    body = request.get_json(force=True) or {}
    actor = actor_from_body(body)

    required = ["courseId", "subjectId", "yearId", "semId", "examDate", "studentId"]
    missing = [k for k in required if not body.get(k)]
    if missing:
        return jsonify({"error": f"Missing: {', '.join(missing)}"}), 400

    is_absent = bool(body.get("isAbsent"))
    scored = body.get("scoredMarks")
    if not is_absent:
        try:
            scored = float(scored)
        except (TypeError, ValueError):
            return jsonify({"error": "Scored marks are required."}), 400
        if scored < 0:
            return jsonify({"error": "Scored marks cannot be negative."}), 400
    else:
        scored = None

    exam_date = _normalize_exam_date(body.get("examDate"))

    conn = get_connection()
    try:
        cursor = conn.cursor()

        division = _external_division(cursor, body["subjectId"])
        if division is None:
            cursor.close()
            return jsonify({"error": "No External Assessment marks are configured for this subject."}), 400
        subject_id = _resolve_subject_id(cursor, body)
        max_marks = division[0]
        if scored is not None and scored > float(max_marks):
            cursor.close()
            return jsonify({"error": f"Scored marks cannot exceed Total Marks ({max_marks})."}), 400

        # one External entry per student + subject
        cursor.execute(
            """
            SELECT 1 FROM tbl_student_marks
            WHERE student_id = %s AND exam_marks_id = (
                SELECT exam_marks_id FROM tbl_exam_marks_master
                WHERE course_subject_id = %s AND exam_type_id = %s
            )
            LIMIT 1
            """,
            (body["studentId"], body["subjectId"], EXTERNAL_ASSESSMENT_EXAM_TYPE_ID),
        )
        if cursor.fetchone():
            cursor.close()
            return jsonify({"error": "External marks are already submitted for this student."}), 409

        _find_or_create_exam_schedule(cursor, {**body, "examDate": exam_date}, actor, subject_id)

        cursor.execute(
            """
            SELECT exam_marks_id FROM tbl_exam_marks_master
            WHERE course_subject_id = %s AND exam_type_id = %s
            LIMIT 1
            """,
            (body["subjectId"], EXTERNAL_ASSESSMENT_EXAM_TYPE_ID),
        )
        setup = cursor.fetchone()
        if setup is None:
            cursor.close()
            return jsonify({"error": "No External Assessment marks are configured for this subject."}), 400
        exam_marks_id = setup[0]

        cursor.execute(
            """
            INSERT INTO tbl_student_marks
                (student_id, subject_id, exam_type_id, exam_cat_id, marks_obtain,
                 total_marks, exam_date, created_by, created_date, status_, exam_marks_id)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, NOW(), 'Active', %s)
            """,
            (
                body["studentId"], subject_id, EXTERNAL_ASSESSMENT_EXAM_TYPE_ID,
                body.get("examCatId"), scored, max_marks, exam_date, actor, exam_marks_id,
            ),
        )
        mark_id = cursor.lastrowid
        conn.commit()
        cursor.close()
        return jsonify({
            "id": mark_id,
            "studentId": body["studentId"],
            "scoredMarks": scored,
            "totalMarks": float(max_marks),
            "isAbsent": is_absent,
        }), 201
    except Exception as exc:
        conn.rollback()
        return jsonify({"error": f"Could not save external marks: {exc}"}), 400
    finally:
        if conn:
            conn.close()


def _reopened(cursor, student_id, subject_id, exam_date):
    """True when a student added to rewrite this exam has Internal marks newer than the External marks."""
    cursor.execute("SELECT 1 FROM tbl_exam_added_student WHERE student_id=%s AND subject_id=%s AND exam_date=%s LIMIT 1",
                   (student_id, subject_id, exam_date))
    if not cursor.fetchone():
        return False
    newest = []
    for exam_type in (1, 2):
        cursor.execute(
            "SELECT MAX(student_marks_id) FROM tbl_student_marks WHERE student_id=%s AND subject_id=%s "
            "AND exam_type_id=%s AND total_marks IS NOT NULL", (student_id, subject_id, exam_type))
        newest.append(cursor.fetchone()[0])
    return bool(newest[0] and newest[1] and newest[0] > newest[1])


def _upsert(cursor, student_id, body, exam_type_id, marks, max_marks, exam_date, actor):
    body = {**body, "subjectId": body.get("masterSubjectId") or body["subjectId"]}
    cursor.execute(
        "SELECT student_marks_id, marks_obtain, total_marks FROM tbl_student_marks WHERE student_id=%s AND subject_id=%s AND exam_type_id=%s AND exam_date=%s ORDER BY student_marks_id DESC LIMIT 1",
        (student_id, body["subjectId"], exam_type_id, exam_date))
    row = cursor.fetchone()
    if row:
        cursor.execute("UPDATE tbl_student_marks SET marks_obtain=%s, total_marks=%s WHERE student_marks_id=%s",
                       (marks, max_marks, row[0]))
        return ("updated", [row[0], None if row[1] is None else float(row[1]), None if row[2] is None else float(row[2])])
    cursor.execute(
        "SELECT exam_marks_id FROM tbl_exam_marks_master WHERE course_id=%s AND subject_id=%s AND exam_type_id=%s LIMIT 1",
        (body["courseId"], body["subjectId"], exam_type_id))
    setup = cursor.fetchone()
    cursor.execute(
        """INSERT INTO tbl_student_marks (student_id, subject_id, exam_type_id, marks_obtain,
           total_marks, exam_date, created_by, created_date, status_, exam_marks_id)
           VALUES (%s,%s,%s,%s,%s,%s,%s,NOW(),'Active',%s)""",
        (student_id, body["subjectId"], exam_type_id, marks, max_marks, exam_date, actor,
         setup[0] if setup else None))
    return ("created", cursor.lastrowid)


def _insert(cursor, student_id, body, exam_type_id, marks, max_marks, exam_date, actor):
    """Always a new row: the earlier attempt stays as it is."""
    body = {**body, "subjectId": body.get("masterSubjectId") or body["subjectId"]}
    cursor.execute(
        "SELECT exam_marks_id FROM tbl_exam_marks_master WHERE course_id=%s AND subject_id=%s AND exam_type_id=%s LIMIT 1",
        (body["courseId"], body["subjectId"], exam_type_id))
    setup = cursor.fetchone()
    cursor.execute(
        """INSERT INTO tbl_student_marks (student_id, subject_id, exam_type_id, marks_obtain,
           total_marks, exam_date, created_by, created_date, status_, exam_marks_id)
           VALUES (%s,%s,%s,%s,%s,%s,%s,NOW(),'Active',%s)""",
        (student_id, body["subjectId"], exam_type_id, marks, max_marks, exam_date, actor,
         setup[0] if setup else None))


def _check(value, max_marks, label):
    try:
        number = float(value)
    except (TypeError, ValueError):
        raise ValueError(f"{label}: marks are required.")
    if not 0 <= number <= float(max_marks):
        raise ValueError(f"{label}: marks must be between 0 and {max_marks}.")
    return number


def _max_for(cursor, course_subject_id, exam_type_id):
    cursor.execute(
        "SELECT max_marks FROM tbl_subject_marks WHERE course_subject_id=%s AND exam_type_id=%s LIMIT 1",
        (course_subject_id, exam_type_id))
    row = cursor.fetchone()
    if not row:
        raise ValueError("Total marks are not configured for this subject.")
    return row[0]


def _save_all(work):
    body = request.get_json(force=True) or {}
    needed = ["instId", "courseId", "subjectId", "yearId", "semId", "examDate", "rows"]
    if not all(body.get(k) for k in needed):
        return jsonify({"error": "Complete the exam details first."}), 400
    conn = get_connection()
    try:
        cursor = conn.cursor()
        exam_date = _normalize_exam_date(body["examDate"])
        actor = actor_from_body(body)
        body = {**body, "masterSubjectId": _master(cursor, body["subjectId"])}
        extra = work(cursor, body, exam_date, actor) or {}
        conn.commit()
        cursor.close()
        return jsonify({"ok": True, "count": len(body["rows"]), **extra})
    except Exception as exc:
        conn.rollback()
        return jsonify({"error": str(exc)}), 400
    finally:
        conn.close()


@external_marks_bp.route("/api/external-marks/bulk", methods=["POST"])
def submit_all():
    def work(cursor, body, exam_date, actor):
        ext_max = _max_for(cursor, body["subjectId"], 2)
        _find_or_create_exam_schedule(cursor, {**body, "examDate": exam_date}, actor)
        _ensure_added_table(cursor)
        for r in body["rows"]:
            name = r.get("registerNo") or r["studentId"]
            if r.get("internalMarks") not in (None, ""):
                int_max = _max_for(cursor, body["subjectId"], 1)
                _upsert(cursor, r["studentId"], body, 1,
                        _check(r["internalMarks"], int_max, f"{name} internal"), int_max, exam_date, actor)
            scored = None if r.get("isAbsent") else _check(r.get("scoredMarks"), ext_max, f"{name} external")
            save = _insert if _reopened(cursor, r["studentId"], body["masterSubjectId"], exam_date) else _upsert
            save(cursor, r["studentId"], body, 2, scored, ext_max, exam_date, actor)
    return _save_all(work)


@external_marks_bp.route("/api/external-marks/upload", methods=["POST"])
def upload_students():
    """Creates / enrols students from the Excel rows and saves their internal marks."""
    def work(cursor, body, exam_date, actor):
        undo = {"students": [], "created": [], "updated": []}
        for n, r in enumerate(body["rows"], start=2):
            reg = str(r.get("Reg No", "")).strip()
            name = str(r.get("Student Name", "")).strip()
            if not reg or not name:
                raise ValueError(f"Excel row {n}: Reg No and Student Name are required.")
            cursor.execute(
                """SELECT d.student_id, e.inst_id, e.course_id FROM tbl_student_det d
                   LEFT JOIN tbl_student_enrol e ON e.student_id = d.student_id
                   WHERE d.student_reg_no=%s LIMIT 1""", (reg,))
            found = cursor.fetchone()
            if found:
                student_id = found[0]
                if (str(found[1]), str(found[2])) != (str(body["instId"]), str(body["courseId"])):
                    raise ValueError(f"Excel row {n}: {reg} belongs to another institute or course.")
            else:
                year = str(r.get("Year of Admission", "")).strip()[:4]
                cursor.execute(
                    """INSERT INTO tbl_student_det (student_reg_no, student_name, student_dob, admission_year,
                       student_father_name, student_gender, created_by, created_date, status_)
                       VALUES (%s,%s,%s,%s,%s,%s,%s,NOW(),'Active')""",
                    (reg, name, r.get("Date of Birth") or None, f"{year}-01-01" if year.isdigit() else None,
                     r.get("Father Name") or None, r.get("Gender") or None, actor))
                student_id = cursor.lastrowid
                undo["students"].append(student_id)
                cursor.execute(
                    """INSERT INTO tbl_student_enrol (student_id, inst_id, course_id, year_id,
                       student_reg_no, created_by, created_date, status_)
                       VALUES (%s,%s,%s,%s,%s,%s,NOW(),'Active')""",
                    (student_id, body["instId"], body["courseId"], body["yearId"], reg, actor))
            keys = (student_id, body["masterSubjectId"], exam_date)
            cursor.execute(
                "SELECT exam_type_id FROM tbl_student_marks WHERE student_id=%s AND subject_id=%s AND exam_date=%s", keys)
            existing = {row[0] for row in cursor.fetchall()}
            if 2 in existing:
                continue  # already submitted for this exam
            value = r.get("Internal Marks")
            if value not in (None, ""):
                int_max = _max_for(cursor, body["subjectId"], 1)
                kind, info = _upsert(cursor, student_id, body, 1, _check(value, int_max, reg), int_max, exam_date, actor)
                undo[kind].append(info)
            elif 1 not in existing:
                # blank marks: still record the student against this subject and exam
                kind, info = _upsert(cursor, student_id, body, 1, None, None, exam_date, actor)
                undo[kind].append(info)
        return {"undo": undo}
    return _save_all(work)


@external_marks_bp.route("/api/external-marks/undo-upload", methods=["POST"])
def undo_upload():
    """Reverts Excel uploads that have not been submitted yet."""
    body = request.get_json(force=True) or {}
    undo = body.get("undo") or {}
    subject_id = body.get("subjectId")
    exam_date = _normalize_exam_date(body.get("examDate"))
    conn = get_connection()
    try:
        cursor = conn.cursor()
        subject_id = _master(cursor, subject_id)
        cursor.execute(
            "SELECT 1 FROM tbl_student_marks WHERE subject_id=%s AND exam_date=%s AND exam_type_id=2 LIMIT 1",
            (subject_id, exam_date))
        submitted = cursor.fetchone()
        ids = undo.get("students", [])
        if submitted and (undo.get("created") or undo.get("updated")):
            raise ValueError("External marks are already submitted for this exam, so the upload cannot be reverted.")
        for mark_id in undo.get("created", []):
            cursor.execute("DELETE FROM tbl_student_marks WHERE student_marks_id=%s AND subject_id=%s AND exam_type_id=1",
                           (mark_id, subject_id))
        for mark_id, marks, total in reversed(undo.get("updated", [])):
            cursor.execute("UPDATE tbl_student_marks SET marks_obtain=%s, total_marks=%s WHERE student_marks_id=%s AND subject_id=%s",
                           (marks, total, mark_id, subject_id))
        for student_id in ids:
            cursor.execute("SELECT 1 FROM tbl_student_marks WHERE student_id=%s LIMIT 1", (student_id,))
            if not cursor.fetchone():
                cursor.execute("DELETE FROM tbl_student_enrol WHERE student_id=%s", (student_id,))
                cursor.execute("DELETE FROM tbl_student_det WHERE student_id=%s", (student_id,))
        conn.commit()
        cursor.close()
        return jsonify({"ok": True})
    except Exception as exc:
        conn.rollback()
        return jsonify({"error": str(exc)}), 400
    finally:
        conn.close()


@external_marks_bp.route("/api/external-marks/remove-unsubmitted", methods=["POST"])
def remove_unsubmitted():
    """Removes students whose internal marks were never submitted from one subject + exam."""
    body = request.get_json(force=True) or {}
    subject_id = body.get("subjectId")
    exam_date = _normalize_exam_date(body.get("examDate"))
    conn = get_connection()
    try:
        cursor = conn.cursor()
        subject_id = _master(cursor, subject_id)
        removed = 0
        for student_id in body.get("studentIds", []):
            keys = (student_id, subject_id, exam_date)
            # only the blank row made by Excel upload, and never once External is submitted
            cursor.execute(
                "SELECT 1 FROM tbl_student_marks WHERE student_id=%s AND subject_id=%s AND exam_date=%s "
                "AND (exam_type_id=2 OR total_marks IS NOT NULL) LIMIT 1", keys)
            if cursor.fetchone():
                continue
            cursor.execute(
                "DELETE FROM tbl_student_marks WHERE student_id=%s AND subject_id=%s AND exam_date=%s AND exam_type_id=1", keys)
            removed += cursor.rowcount
            # delete the student too only if Excel created them: no contact details, documents or other marks
            cursor.execute(
                """SELECT 1 FROM tbl_student_det d WHERE d.student_id=%s
                   AND COALESCE(d.student_email,'')='' AND COALESCE(d.student_mobile,'')=''
                   AND NOT EXISTS (SELECT 1 FROM tbl_student_documents x WHERE x.student_id=d.student_id)
                   AND NOT EXISTS (SELECT 1 FROM tbl_student_marks m WHERE m.student_id=d.student_id)""",
                (student_id,))
            if cursor.fetchone():
                cursor.execute("DELETE FROM tbl_student_enrol WHERE student_id=%s", (student_id,))
                cursor.execute("DELETE FROM tbl_student_det WHERE student_id=%s", (student_id,))
        conn.commit()
        cursor.close()
        return jsonify({"removed": removed})
    except Exception as exc:
        conn.rollback()
        return jsonify({"error": str(exc)}), 400
    finally:
        conn.close()


# ------------------------------------------------------------------ arrears
def _division(cursor, subject_id, exam_type_id):
    cursor.execute(
        "SELECT max_marks, pass_marks FROM tbl_subject_marks WHERE course_subject_id=%s AND exam_type_id=%s LIMIT 1",
        (subject_id, exam_type_id))
    return cursor.fetchone()


def _latest(cursor, student_id, subject_id, exam_type_id):
    cursor.execute(
        """SELECT marks_obtain, exam_date FROM tbl_student_marks WHERE student_id=%s AND subject_id=%s
           AND exam_type_id=%s ORDER BY student_marks_id DESC LIMIT 1""", (student_id, subject_id, exam_type_id))
    return cursor.fetchone()


def _arrears_for(cursor, reg_no):
    """A subject is an arrear when the latest External is failed or Absent,
    or the latest Internal is below its pass mark."""
    cursor.execute(
        """SELECT d.student_id, d.student_name, i.inst_name, c.course_desc, e.course_id
           FROM tbl_student_det d
           JOIN tbl_student_enrol e ON e.student_id = d.student_id
           LEFT JOIN tbl_inst_master i ON i.inst_id = e.inst_id
           LEFT JOIN tbl_course_master c ON c.course_id = e.course_id
           WHERE d.student_reg_no = %s LIMIT 1""", (reg_no,))
    student = cursor.fetchone()
    if not student:
        return None, []
    # marks are stored against the master subject; any subject with Internal or External marks counts
    cursor.execute("SELECT DISTINCT subject_id FROM tbl_student_marks WHERE student_id=%s "
                   "AND (exam_type_id=2 OR total_marks IS NOT NULL)", (student[0],))
    arrears = []
    for (master_id,) in cursor.fetchall():
        # the screens know this subject by its course-subject mapping id (Year / Semester wise)
        cursor.execute(
            "SELECT course_subject_id FROM tbl_course_subject_map WHERE course_id=%s AND subject_id=%s "
            "AND COALESCE(status_, 1) <> 2 ORDER BY year_id, sem_id", (student[4], master_id))
        csids = [r[0] for r in cursor.fetchall()] or [master_id]
        ext_div = int_div = None
        for csid in csids:
            ext_div, int_div = _division(cursor, csid, 2), _division(cursor, csid, 1)
            if ext_div or int_div:
                break
        if not ext_div and not int_div:
            continue
        ext = _latest(cursor, student[0], master_id, 2)
        cursor.execute(
            """SELECT marks_obtain, exam_date FROM tbl_student_marks WHERE student_id=%s AND subject_id=%s
               AND exam_type_id=1 AND total_marks IS NOT NULL ORDER BY student_marks_id DESC LIMIT 1""",
            (student[0], master_id))
        internal = cursor.fetchone()
        ext_failed = bool(ext and ext_div and (ext[0] is None or float(ext[0]) < float(ext_div[1] or 0)))
        int_failed = bool(internal and int_div and (internal[0] is None or float(internal[0]) < float(int_div[1] or 0)))
        if not (ext_failed or int_failed):
            continue
        cursor.execute(
            """SELECT s.subject_desc, y.year_desc FROM tbl_course_subject_map m
               JOIN tbl_subject_master s ON s.subject_id = m.subject_id
               LEFT JOIN tbl_year_master y ON y.year_id = m.year_id
               WHERE m.course_subject_id=%s""", (csids[0],))
        subject = cursor.fetchone() or ("", "")
        prev = (ext[1] if ext and ext_failed else None) or (internal[1] if internal else None) or (ext[1] if ext else None)
        arrears.append({
            "subjectId": csids[0], "subjectIds": csids, "masterSubjectId": master_id,
            "subject": subject[0], "year": subject[1],
            "previousExam": prev.strftime("%b %Y") if prev else "",
            "previousDate": str(prev)[:10] if prev else "",
            "externalEntered": bool(ext),
            "previousExternal": None if not ext or ext[0] is None else float(ext[0]),
            "internalMarks": float(internal[0]) if internal and internal[0] is not None else None,
            "internalAbsent": bool(internal and internal[0] is None),
            "externalFailed": ext_failed, "internalFailed": int_failed,
            "totalMarks": float(ext_div[0]) if ext_div else None, "passMarks": float(ext_div[1] or 0) if ext_div else None,
            "internalTotal": float(int_div[0]) if int_div else None,
            "internalPass": float(int_div[1] or 0) if int_div else None,
        })
    return student, arrears


@external_marks_bp.route("/api/external-marks/arrears", methods=["GET"])
def get_arrears():
    reg_no = (request.args.get("regNo") or "").strip()
    conn = get_connection()
    try:
        cursor = conn.cursor()
        student, arrears = _arrears_for(cursor, reg_no)
        cursor.close()
        if not student:
            return jsonify({"error": "Reg No not found."}), 404
        return jsonify({"studentId": student[0], "name": student[1], "institute": student[2],
                        "course": student[3], "arrears": arrears})
    finally:
        conn.close()


def _failed_in_subject(cursor, student_id, subject_id, master_id=None):
    """True when the student's latest internal OR latest external in this subject is below the
    pass mark, or he was absent. An internal failure counts even if no external was written yet."""
    ext_div, int_div = _division(cursor, subject_id, 2), _division(cursor, subject_id, 1)
    marks_subject = master_id or subject_id  # marks are stored against the master subject
    ext = _latest(cursor, student_id, marks_subject, 2)
    cursor.execute(
        """SELECT marks_obtain FROM tbl_student_marks WHERE student_id=%s AND subject_id=%s
           AND exam_type_id=1 AND total_marks IS NOT NULL ORDER BY student_marks_id DESC LIMIT 1""",
        (student_id, marks_subject))
    internal = cursor.fetchone()
    ext_failed = bool(ext and ext_div and (ext[0] is None or float(ext[0]) < float(ext_div[1] or 0)))
    int_failed = bool(internal and int_div and (internal[0] is None or float(internal[0]) < float(int_div[1] or 0)))
    return ext_failed or int_failed


@external_marks_bp.route("/api/external-marks/arrear-student", methods=["GET"])
def arrear_student():
    """Internal Marks Management -> Arrear -> Reg No + Add.
    The student is accepted only if he/she belongs to the selected institute, course and
    admission year AND failed or was absent (Internal or External) in the selected subject."""
    reg_no = (request.args.get("regNo") or "").strip()
    inst_id = request.args.get("instId")
    course_id = request.args.get("courseId")
    subject_id = request.args.get("subjectId")
    admission_year = (request.args.get("admissionYear") or "").strip()
    if not reg_no or not subject_id:
        return jsonify({"error": "Reg No and Subject are required."}), 400
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            """SELECT d.admission_year, e.inst_id, e.course_id
               FROM tbl_student_det d JOIN tbl_student_enrol e ON e.student_id = d.student_id
               WHERE d.student_reg_no = %s LIMIT 1""", (reg_no,))
        row = cursor.fetchone()
        if not row:
            cursor.close()
            return jsonify({"error": "Reg No not found."}), 404
        if (inst_id and str(row[1]) != str(inst_id)) or (course_id and str(row[2]) != str(course_id)):
            cursor.close()
            return jsonify({"error": "This student does not belong to the selected institute / course."}), 400
        # no Year / Year of Admission check: a failed student rewrites with whatever batch is writing now
        cursor.execute("SELECT student_id, student_name FROM tbl_student_det WHERE student_reg_no = %s LIMIT 1", (reg_no,))
        student = cursor.fetchone()
        failed = _failed_in_subject(cursor, student[0], int(subject_id), _master(cursor, subject_id))
        cursor.close()
        if not failed:
            return jsonify({"error": f"{student[1]} has not failed or been absent in this subject, so cannot be added."}), 400
        return jsonify({"studentId": student[0], "regNo": reg_no, "name": student[1]})
    finally:
        conn.close()


@external_marks_bp.route("/api/external-marks/arrear-students", methods=["GET"])
def arrear_students():
    """Internal Marks Management -> Exam Type = Arrear.
    Every student of the selected institute / course / admission year who failed or was
    absent (Internal or External) in the selected subject."""
    inst_id = request.args.get("instId")
    course_id = request.args.get("courseId")
    subject_id = request.args.get("subjectId")
    admission_year = (request.args.get("admissionYear") or "").strip()
    if not course_id or not subject_id:
        return jsonify({"error": "Course and Subject are required."}), 400
    conn = get_connection()
    try:
        cursor = conn.cursor()
        sql = """SELECT DISTINCT d.student_reg_no, d.admission_year
                 FROM tbl_student_det d JOIN tbl_student_enrol e ON e.student_id = d.student_id
                 WHERE e.course_id = %s"""
        args = [course_id]
        if inst_id:
            sql += " AND e.inst_id = %s"
            args.append(inst_id)
        cursor.execute(sql + " ORDER BY d.student_reg_no", tuple(args))
        # every failed student of the course; the screen filters by Year of Admission and tells
        # the user when failed students exist under another admission year
        regs = [(r[0], str(r[1] or "")[:4]) for r in cursor.fetchall()]
        out = []
        for reg_no, adm_year in regs:
            student, arrears = _arrears_for(cursor, reg_no)
            item = next((a for a in arrears if str(subject_id) in [str(x) for x in a["subjectIds"]]), None)
            if item:
                out.append({"studentId": student[0], "regNo": reg_no, "name": student[1], "admissionYear": adm_year, **item})
        cursor.close()
        return jsonify(out)
    finally:
        conn.close()


@external_marks_bp.route("/api/external-marks/arrear-list", methods=["GET"])
def arrear_list():
    """Every student who currently has an arrear, one row per subject."""
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("""SELECT DISTINCT d.student_reg_no FROM tbl_student_det d
                          JOIN tbl_student_marks m ON m.student_id = d.student_id AND m.exam_type_id = 2
                          ORDER BY d.student_reg_no""")
        out = []
        for (reg_no,) in cursor.fetchall():
            student, arrears = _arrears_for(cursor, reg_no)
            for a in arrears:
                out.append({"regNo": reg_no, "name": student[1], "institute": student[2], "course": student[3], **a})
        cursor.close()
        return jsonify(out)
    finally:
        conn.close()


@external_marks_bp.route("/api/external-marks/arrear", methods=["POST"])
def submit_arrear():
    body = request.get_json(force=True) or {}
    exam_date = date.today().isoformat()  # the attempt is recorded on the day it is entered
    if not body.get("regNo") or not body.get("rows"):
        return jsonify({"error": "Reg No and marks are required."}), 400
    conn = get_connection()
    try:
        cursor = conn.cursor()
        student, arrears = _arrears_for(cursor, str(body["regNo"]).strip())
        if not student:
            raise ValueError("Reg No not found.")
        pending = {c: a for a in arrears for c in a["subjectIds"]}
        actor = actor_from_body(body)
        cursor.execute("SELECT course_id FROM tbl_student_enrol WHERE student_id=%s LIMIT 1", (student[0],))
        course_id = cursor.fetchone()[0]
        result = []
        for r in body["rows"]:
            item = pending.get(r["subjectId"])
            if not item:
                raise ValueError("This subject is not an arrear for the student.")
            name = item["subject"]
            ctx = {"subjectId": item["masterSubjectId"], "courseId": course_id}
            has = lambda v: v not in (None, "")
            ext_given = item["externalFailed"] and (r.get("isAbsent") or has(r.get("scoredMarks")))
            int_given = item["internalFailed"] and (r.get("isInternalAbsent") or has(r.get("internalMarks")))
            if not (ext_given or int_given):
                raise ValueError(f"{name}: enter the new marks.")
            passed = True
            if ext_given:
                scored = None if r.get("isAbsent") else _check(r.get("scoredMarks"), item["totalMarks"], f"{name} external")
                _upsert(cursor, student[0], ctx, 2, scored, item["totalMarks"], exam_date, actor)
                passed = passed and scored is not None and scored >= item["passMarks"]
            elif item["externalFailed"]:
                passed = False
            if int_given:
                internal = None if r.get("isInternalAbsent") else _check(r.get("internalMarks"), item["internalTotal"], f"{name} internal")
                _upsert(cursor, student[0], ctx, 1, internal, item["internalTotal"], exam_date, actor)
                passed = passed and internal is not None and internal >= item["internalPass"]
            elif item["internalFailed"]:
                passed = False
            result.append({"subject": name, "result": "Pass" if passed else "Arrear"})
        conn.commit()
        cursor.close()
        return jsonify({"ok": True, "results": result})
    except Exception as exc:
        conn.rollback()
        return jsonify({"error": str(exc)}), 400
    finally:
        conn.close()


# ---------------------------------------------------- updated marks + result
@external_marks_bp.route("/api/external-marks/updates", methods=["POST"])
def mark_updates():
    """For each {studentId, subjectId, examDate}: marks entered AFTER that exam (arrear attempts)
    and the current Pass / Fail result from the latest internal and external marks."""
    items = (request.get_json(force=True) or {}).get("items", [])
    conn = get_connection()
    try:
        cursor = conn.cursor()
        out, config = {}, {}
        # every approved Internal request, oldest first: it still has marks that a later approval replaced
        cursor.execute("SELECT payload_json FROM tbl_pending_changes WHERE entity_type='internal_marks' "
                       "AND status_='Approved' ORDER BY reviewed_date, change_id")
        history = {}
        for (text,) in cursor.fetchall():
            p = json.loads(text or "{}")
            history.setdefault((str(p.get("studentId")), str(p.get("subjectId"))), []).append(p.get("scoredMarks"))
        for it in items:
            sid, subject = it.get("studentId"), it.get("subjectId")
            if not sid or not subject:
                continue
            exam_date = _normalize_exam_date(it.get("examDate"))
            if subject not in config:
                config[subject] = (_division(cursor, subject, 1), _division(cursor, subject, 2))
            int_div, ext_div = config[subject]
            msub = _master(cursor, subject)
            parts = {}
            for exam_type in (1, 2):
                # every attempt in order: the first is the original, the last one after it is the update
                cursor.execute(
                    "SELECT student_marks_id, marks_obtain, exam_date FROM tbl_student_marks WHERE student_id=%s AND subject_id=%s "
                    "AND exam_type_id=%s " + ("AND total_marks IS NOT NULL " if exam_type == 1 else "") +
                    "ORDER BY student_marks_id", (sid, msub, exam_type))
                attempts = cursor.fetchall()
                parts[exam_type] = {"first": attempts[0] if attempts else None,
                                    "latest": attempts[-1] if attempts else None,
                                    "updated": len(attempts) > 1}
                approved = history.get((str(sid), str(subject)), [])
                if exam_type == 1 and attempts and len(approved) > len(attempts):
                    parts[1]["first"] = (None, approved[0], None)
                    parts[1]["updated"] = True
            result = ""
            li, le = parts[1]["latest"], parts[2]["latest"]
            if li and le and int_div and ext_div:
                ok = le[1] is not None and li[1] is not None and float(le[1]) >= float(ext_div[1] or 0) and float(li[1]) >= float(int_div[1] or 0)
                result = "Pass" if ok else "Fail"
            elif le and ext_div and (le[1] is None or float(le[1]) < float(ext_div[1] or 0)):
                result = "Fail"
            def verdict(latest, division, allow_absent):
                if not latest or not division:
                    return ""
                if latest[1] is None:
                    return "Fail" if allow_absent else ""
                return "Pass" if float(latest[1]) >= float(division[1] or 0) else "Fail"
            out[f"{sid}-{subject}"] = {
                "internalResult": verdict(li, int_div, True),    # internal marks only (absent = Fail)
                "externalResult": verdict(le, ext_div, True),    # external marks only (absent = Fail)
                "updatedInternal": float(li[1]) if parts[1]["updated"] and li[1] is not None else None,
                "updatedInternalAbsent": bool(parts[1]["updated"] and li[1] is None),
                "updatedExternal": float(le[1]) if parts[2]["updated"] and le[1] is not None else None,
                "updatedExternalAbsent": bool(parts[2]["updated"] and le[1] is None),
                "result": result,
                "originalExternal": None if not parts[2]["first"] or parts[2]["first"][1] is None else float(parts[2]["first"][1]),
                "originalInternal": None if not parts[1]["first"] or parts[1]["first"][1] is None else float(parts[1]["first"][1]),
            }
        cursor.close()
        return jsonify(out)
    finally:
        conn.close()


# ------------------------------------------------------- upload from master
@external_marks_bp.route("/api/external-marks/map-master", methods=["POST"])
def map_from_master():
    """Loads the registered students (institute + course + year [+ admission year]) into one
    subject + exam, as blank rows, so they appear in the marks table."""
    body = request.get_json(force=True) or {}
    needed = ["instId", "courseId", "subjectId", "yearId", "examDate"]
    exam_date = _normalize_exam_date(body.get("examDate"))
    if not all(body.get(k) for k in needed) or not exam_date:
        return jsonify({"error": "Complete the exam details first."}), 400
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            """SELECT d.student_id, d.admission_year, d.student_reg_no, e.course_id, e.year_id, d.student_name FROM tbl_student_det d
               JOIN tbl_student_enrol e ON e.student_id = d.student_id
               WHERE e.inst_id=%s AND e.course_id=%s ORDER BY d.student_reg_no""",
            (body["instId"], body["courseId"]))
        found = cursor.fetchall()
        # the Year a student is in = next Year after both semesters of a Year are completed
        now_year = year_ids_for(cursor, [(r[0], r[3], r[4]) for r in found])
        reg_no = str(body.get("regNo") or "").strip().lower()  # Search: load only this student
        students = [r[0] for r in found
                    if str(now_year.get(r[0])) == str(body["yearId"])
                    and (not body.get("admissionYear") or str(r[1] or "")[:4] == str(body["admissionYear"]))
                    and (not reg_no or str(r[2] or "").strip().lower() == reg_no)]
        if reg_no and not students:
            cursor.close()
            return jsonify({"error": f"No student found with Reg No {body.get('regNo')} for this selection."}), 404
        # why the other students of this course are NOT in the selected Year (shown on screen)
        why = not_promoted_reasons(
            cursor, body["courseId"], body["yearId"],
            [(r[0], r[2], r[5], r[4]) for r in found
             if str(now_year.get(r[0])) != str(body["yearId"])
             and (not reg_no or str(r[2] or "").strip().lower() == reg_no)])
        actor = actor_from_body(body)
        mid = _master(cursor, body["subjectId"])
        ctx = {"subjectId": mid, "courseId": body["courseId"]}
        for student_id in students:
            cursor.execute(
                "SELECT 1 FROM tbl_student_marks WHERE student_id=%s AND subject_id=%s AND exam_date=%s LIMIT 1",
                (student_id, mid, exam_date))
            if not cursor.fetchone():
                _upsert(cursor, student_id, ctx, 1, None, None, exam_date, actor)  # blank row = mapped to this exam
        # students added by Reg No (failed / absent, rewriting this exam) stay in the list
        _ensure_added_table(cursor)
        cursor.execute("SELECT student_id FROM tbl_exam_added_student WHERE subject_id=%s AND exam_date=%s",
                       (mid, exam_date))
        added = [r[0] for r in cursor.fetchall()]
        conn.commit()
        cursor.close()
        return jsonify({"ok": True, "count": len(students), "studentIds": students, "addedIds": added,
                        "noSetup": why["noSetup"], "waiting": why["waiting"]})
    except Exception as exc:
        conn.rollback()
        return jsonify({"error": str(exc)}), 400
    finally:
        conn.close()


def _ensure_added_table(cursor):
    cursor.execute("""CREATE TABLE IF NOT EXISTS tbl_exam_added_student (
        id INT PRIMARY KEY AUTO_INCREMENT, student_id INT NOT NULL, subject_id INT NOT NULL,
        exam_date DATE NOT NULL, added_by VARCHAR(100) NULL,
        UNIQUE KEY uq_added (student_id, subject_id, exam_date))""")


@external_marks_bp.route("/api/external-marks/add-student", methods=["POST"])
def add_exam_student():
    """A failed / absent student is added to one subject + exam so he can rewrite it
    (he is listed there whatever his Year or Year of Admission)."""
    body = request.get_json(force=True) or {}
    exam_date = _normalize_exam_date(body.get("examDate"))
    if not all(body.get(k) for k in ("studentId", "subjectId", "courseId")) or not exam_date:
        return jsonify({"error": "Complete the exam details first."}), 400
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT student_reg_no FROM tbl_student_det WHERE student_id=%s", (body["studentId"],))
        row = cursor.fetchone()
        mid = _master(cursor, body["subjectId"])
        if not row or not _failed_in_subject(cursor, body["studentId"], body["subjectId"], mid):
            raise ValueError("This student has not failed or been absent in this subject.")
        _ensure_added_table(cursor)
        cursor.execute("INSERT IGNORE INTO tbl_exam_added_student (student_id, subject_id, exam_date, added_by) VALUES (%s,%s,%s,%s)",
                       (body["studentId"], mid, exam_date, actor_from_body(body)))
        cursor.execute("SELECT 1 FROM tbl_student_marks WHERE student_id=%s AND subject_id=%s AND exam_date=%s LIMIT 1",
                       (body["studentId"], mid, exam_date))
        if not cursor.fetchone():
            _upsert(cursor, body["studentId"], {"subjectId": mid, "courseId": body["courseId"]},
                    1, None, None, exam_date, actor_from_body(body))
        conn.commit()
        cursor.close()
        return jsonify({"ok": True})
    except Exception as exc:
        conn.rollback()
        return jsonify({"error": str(exc)}), 400
    finally:
        conn.close()