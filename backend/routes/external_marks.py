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

from flask import Blueprint, jsonify, request

from db import get_connection
from utils import actor_from_body
from routes.student_reg import (
    _find_or_create_exam_schedule,
    _normalize_exam_date,
    _resolve_subject_id,
)

external_marks_bp = Blueprint("external_marks", __name__)

EXTERNAL_ASSESSMENT_EXAM_TYPE_ID = 2  # tbl_exam_type_master: 2 = External Assessment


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
    if not subject_id:
        return jsonify([])

    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            SELECT sm.student_marks_id, sm.student_id, sm.marks_obtain, sm.total_marks
            FROM tbl_student_marks sm
            JOIN tbl_exam_marks_master em ON em.exam_marks_id = sm.exam_marks_id
            WHERE em.course_subject_id = %s AND em.exam_type_id = %s
            """,
            (subject_id, exam_type_id),
        )
        rows = cursor.fetchall()
        cursor.close()
        return jsonify([
            {
                "id": r[0],
                "studentId": r[1],
                "scoredMarks": float(r[2]) if r[2] is not None else None,
                "totalMarks": float(r[3]) if r[3] is not None else None,
                # a submitted row with no marks means the student was Absent
                "isAbsent": r[2] is None,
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