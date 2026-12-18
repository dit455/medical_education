"""Exam Schedule: the Month + Year list that feeds External Marks."""
import re
from flask import Blueprint, jsonify, request
from db import get_connection

exam_months_bp = Blueprint("exam_months", __name__)

def _run(sql, args=(), fetch=False):
    conn = get_connection()
    try:
        cur = conn.cursor()
        cur.execute("""CREATE TABLE IF NOT EXISTS tbl_exam_month_year (
            id INT PRIMARY KEY AUTO_INCREMENT, exam_month VARCHAR(30) NOT NULL,
            exam_year INT NOT NULL, UNIQUE KEY uq_month_year (exam_month, exam_year))""")
        cur.execute(sql, args)
        out = cur.fetchall() if fetch else cur.rowcount
        conn.commit()
        cur.close()
        return out
    finally:
        conn.close()

@exam_months_bp.route("/api/exam-months", methods=["GET"])
def list_months():
    rows = _run("SELECT id, exam_month, exam_year FROM tbl_exam_month_year ORDER BY exam_year DESC, id DESC", fetch=True)
    return jsonify([{"id": r[0], "month": r[1], "year": r[2], "label": f"{r[1]} {r[2]}"} for r in rows])

@exam_months_bp.route("/api/exam-months", methods=["POST"])
def add_month():
    body = request.get_json(force=True) or {}
    month = str(body.get("month", "")).strip()
    year = str(body.get("year", "")).strip()
    if not re.match(r"^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*([\s-]+[a-z]+)?$", month, re.I):
        return jsonify({"error": "Enter a month like Aug-Sept."}), 400
    if not re.match(r"^\d{4}$", year):
        return jsonify({"error": "Enter a 4-digit year."}), 400
    if not _run("INSERT IGNORE INTO tbl_exam_month_year (exam_month, exam_year) VALUES (%s, %s)", (month, int(year))):
        return jsonify({"error": "This month and year is already added."}), 409
    return jsonify({"ok": True}), 201

@exam_months_bp.route("/api/exam-months/<int:item_id>", methods=["DELETE"])
def delete_month(item_id):
    _run("DELETE FROM tbl_exam_month_year WHERE id = %s", (item_id,))
    return jsonify({"ok": True})