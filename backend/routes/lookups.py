"""Read-only lookup tables (regions, years, exam sems, course/subject masters)."""

from flask import Blueprint, jsonify, request
import requests

from db import get_connection
from utils import status_to_label


lookups_bp = Blueprint("lookups", __name__)


@lookups_bp.route("/api/regions", methods=["GET"])
def get_regions():
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT region_id, region_desc FROM tbl_region_master WHERE status_ = 1"
        )
        rows = cursor.fetchall()
        cursor.close()
        return jsonify([{"id": r[0], "name": r[1]} for r in rows])
    finally:
        conn.close()


@lookups_bp.route("/api/categories", methods=["GET"])
def get_categories():
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT cat_id, cat_desc FROM tbl_category_master WHERE status_ = 1"
        )
        rows = cursor.fetchall()
        cursor.close()
        return jsonify([{"id": r[0], "name": r[1]} for r in rows])
    finally:
        conn.close()


@lookups_bp.route("/api/course-categories", methods=["GET"])
def get_course_categories():
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT course_category_id, course_category_desc FROM tbl_course_category_master WHERE status_ = 1 ORDER BY course_category_id"
        )
        rows = cursor.fetchall()
        cursor.close()
        return jsonify([{"id": r[0], "name": r[1]} for r in rows])
    finally:
        conn.close()


@lookups_bp.route("/api/subject-categories", methods=["GET"])
def get_subject_categories():
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT subject_category_id, subject_category_desc FROM tbl_subject_category_master WHERE status_ = 1 ORDER BY subject_category_id"
        )
        rows = cursor.fetchall()
        cursor.close()
        return jsonify([{"id": r[0], "name": r[1]} for r in rows])
    finally:
        conn.close()


@lookups_bp.route("/api/years", methods=["GET"])
def get_years():
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT year_id, year_desc FROM tbl_year_master WHERE status_ = 1")
        rows = cursor.fetchall()
        cursor.close()
        return jsonify([{"id": r[0], "name": r[1]} for r in rows])
    finally:
        conn.close()


@lookups_bp.route("/api/exam-sems", methods=["GET"])
def get_exam_sems():
    conn = get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT sem_id, sem_desc FROM tbl_exam_sem_master WHERE status_ = 1"
        )
        rows = cursor.fetchall()
        cursor.close()
        return jsonify([{"id": r[0], "name": r[1]} for r in rows])
    finally:
        conn.close()


@lookups_bp.route("/api/courses", methods=["GET"])
def get_courses():
    # Dropdowns/pickers elsewhere want Active-only (the default). The Course
    # Master admin screen passes include_inactive=1 so it can show every
    # course, Inactive ones included, with their real status. It also passes
    # include_deleted=1 so soft-deleted courses can be restored.
    include_inactive = request.args.get("include_inactive") == "1"
    include_deleted = request.args.get("include_deleted") == "1"
    conn = get_connection()
    try:
        cursor = conn.cursor()
        query = """
            SELECT c.course_id, c.course_desc, c.course_abbr, c.status_,
                   cc.course_category_desc, c.qualifying_exam, c.duration_months, c.no_of_seats
            FROM tbl_course_master c
            LEFT JOIN tbl_course_category_master cc ON cc.course_category_id = c.course_category_id
        """
        if not include_deleted:
            if not include_inactive:
                query += " WHERE c.status_ = 1"
            else:
                query += " WHERE COALESCE(c.status_, 1) <> 2"
        cursor.execute(query)
        rows = cursor.fetchall()
        cursor.close()
        return jsonify([
            {
                "id": r[0], "name": r[1], "abbreviation": r[2], "status": status_to_label(r[3]),
                "category": r[4], "qualifyingExam": r[5], "durationMonths": r[6], "seats": r[7],
            }
            for r in rows
        ])
    finally:
        conn.close()


@lookups_bp.route("/api/subjects", methods=["GET"])
def get_all_subjects():
    # Same include_inactive convention as /api/courses above.
    include_inactive = request.args.get("include_inactive") == "1"
    conn = get_connection()
    try:
        cursor = conn.cursor()
        query = """
            SELECT s.subject_id, s.subject_desc, s.status_, sc.subject_category_desc
            FROM tbl_subject_master s
            LEFT JOIN tbl_subject_category_master sc ON sc.subject_category_id = s.subject_category_id
        """
        if not include_inactive:
            query += " WHERE s.status_ = 1"
        else:
            query += " WHERE COALESCE(s.status_, 1) <> 2"
        cursor.execute(query)
        rows = cursor.fetchall()
        cursor.close()
        return jsonify([
            {"id": r[0], "name": r[1], "status": status_to_label(r[2]), "category": r[3]}
            for r in rows
        ])
    finally:
        conn.close()


@lookups_bp.route("/api/pincode/<pin>", methods=["GET"])
def pincode_lookup(pin):
    if not (pin.isdigit() and len(pin) == 6):
        return jsonify({"error": "Invalid pincode"}), 400
    try:
        r = requests.get(
            f"https://api.postalpincode.in/pincode/{pin}",
            timeout=8,
            headers={"User-Agent": "Mozilla/5.0"},
        )
        r.raise_for_status()
        return jsonify(r.json())
    except Exception as e:
        print("PINCODE LOOKUP ERROR:", repr(e), flush=True)
        return jsonify({"error": f"Lookup failed: {e}"}), 502