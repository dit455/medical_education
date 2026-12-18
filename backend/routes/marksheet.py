"""Marksheet (Department side - BOME / BOEN).

GET /api/marksheet?regNo=<register no>[&examDate=YYYY-MM-DD]

Builds one student's Statement of Marks from the Internal (exam type 1) and
External (exam type 2) marks already entered:

  * student / course / institution come from tbl_student_det + tbl_student_enrol
  * marks come from tbl_student_marks (subject_id = course-subject mapping id)
  * Max / Pass come from the subject's Internal and External configuration
    (tbl_subject_marks) - "Theory / Practical" on the sheet is the External part
  * Result per part: P if scored >= pass marks, F if below, A if absent
  * Total words are read digit by digit (184 -> ONE EIGHT FOUR), as on the
    printed Board marksheet.
"""

from decimal import Decimal

from flask import Blueprint, jsonify, request

from db import get_connection

marksheet_bp = Blueprint("marksheet", __name__)

INTERNAL = 1
EXTERNAL = 2

_DIGIT_WORDS = {
    "0": "ZERO", "1": "ONE", "2": "TWO", "3": "THREE", "4": "FOUR",
    "5": "FIVE", "6": "SIX", "7": "SEVEN", "8": "EIGHT", "9": "NINE",
    ".": "POINT",
}
_MONTHS = [
    "JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY",
    "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER",
]


def _num(value):
    if value is None:
        return None
    if isinstance(value, Decimal):
        value = float(value)
    return int(value) if float(value).is_integer() else round(float(value), 2)


def _words(value):
    """Digit-by-digit words: 184 -> 'ONE EIGHT FOUR', 83.5 -> 'EIGHT THREE POINT FIVE'."""
    if value is None:
        return ""
    return " ".join(_DIGIT_WORDS.get(ch, "") for ch in str(_num(value)) if ch in _DIGIT_WORDS)


def _result(scored, pass_marks, is_absent):
    """P / F / A for one part (internal or theory). '' when nothing is entered."""
    if is_absent:
        return "A"
    if scored is None:
        return ""
    return "P" if scored >= (pass_marks or 0) else "F"


def _year_number(year_desc):
    digits = "".join(ch for ch in (year_desc or "") if ch.isdigit())
    return digits or (year_desc or "")


@marksheet_bp.route("/api/marksheet", methods=["GET"])
def get_marksheet():
    reg_no = (request.args.get("regNo") or "").strip()
    if not reg_no:
        return jsonify({"error": "Enter a Register No."}), 400
    exam_date_arg = (request.args.get("examDate") or "").strip()

    conn = get_connection()
    try:
        cursor = conn.cursor()

        # ---------- student ----------
        cursor.execute(
            """
            SELECT d.student_id, d.student_reg_no, d.student_name, d.student_gender,
                   d.admission_year, e.course_id, e.year_id, e.inst_id,
                   c.course_desc, i.inst_name
            FROM tbl_student_det d
            JOIN tbl_student_enrol e ON e.student_id = d.student_id
            LEFT JOIN tbl_course_master c ON c.course_id = e.course_id
            LEFT JOIN tbl_inst_master i ON i.inst_id = e.inst_id
            WHERE UPPER(TRIM(d.student_reg_no)) = UPPER(%s)
            ORDER BY e.student_enrol_id DESC
            LIMIT 1
            """,
            (reg_no,),
        )
        row = cursor.fetchone()
        if row is None:
            cursor.close()
            return jsonify({"error": f"No student found with Register No {reg_no}."}), 404

        (student_id, student_reg_no, name, gender, admission_year, course_id,
         _year_id, _inst_id, course_name, inst_name) = row

        student = {
            "id": student_id,
            "registerNo": student_reg_no,
            "name": (name or "").upper(),
            "gender": gender or "",
            "yearOfAdmission": str(admission_year)[:4] if admission_year else "",
            "course": (course_name or "").upper(),
            "institute": (inst_name or "").upper(),
        }

        # ---------- every mark of this student ----------
        cursor.execute(
            """
            SELECT subject_id, exam_type_id, marks_obtain, total_marks, exam_date, student_marks_id
            FROM tbl_student_marks
            WHERE student_id = %s AND exam_type_id IN (%s, %s)
            ORDER BY student_marks_id
            """,
            (student_id, INTERNAL, EXTERNAL),
        )
        marks = cursor.fetchall()

        if not marks:
            cursor.close()
            return jsonify({
                "student": student, "sessions": [], "examDate": None,
                "examLabel": "", "subjects": [],
                "message": "No marks have been entered for this student yet.",
            })

        # the marksheet always shows the LATEST mark of every subject, so an
        # arrear that was cleared later replaces the old failed mark
        by_subject = {}
        for subject_id, exam_type, scored, total, exam_date, mark_id in marks:
            by_subject.setdefault(subject_id, {}).setdefault(exam_type, []).append(
                (str(exam_date) if exam_date else "", scored, total, mark_id)
            )

        def pick(entries, exam_type):
            rows = entries.get(exam_type, [])
            if exam_type == INTERNAL:  # no mark and no total = blank upload row ("not entered yet"); no mark with a total = Absent
                rows = [r for r in rows if r[1] is not None or r[2] is not None]
            return rows[-1] if rows else None

        subject_ids = list(by_subject.keys())
        latest_entry = (0, "")

        # ---------- subject details + Max / Pass configuration ----------
        placeholders = ",".join(["%s"] * len(subject_ids))
        cursor.execute(
            f"""
            SELECT m.course_subject_id, s.subject_desc, y.year_desc, m.priority_id
            FROM tbl_course_subject_map m
            JOIN tbl_subject_master s ON s.subject_id = m.subject_id
            LEFT JOIN tbl_year_master y ON y.year_id = m.year_id
            WHERE m.course_subject_id IN ({placeholders})
            """,
            tuple(subject_ids),
        )
        details = {r[0]: r for r in cursor.fetchall()}

        cursor.execute(
            f"""
            SELECT course_subject_id, exam_type_id, max_marks, pass_marks
            FROM tbl_subject_marks
            WHERE course_subject_id IN ({placeholders})
            """,
            tuple(subject_ids),
        )
        config = {(r[0], r[1]): (r[2], r[3]) for r in cursor.fetchall()}
        cursor.close()

        # ---------- build the rows ----------
        out = []
        for sid in subject_ids:
            if sid not in details:
                continue
            _, subject_name, year_desc, priority = details[sid]
            entries = by_subject.get(sid, {})

            parts = {}
            for exam_type in (EXTERNAL, INTERNAL):
                picked = pick(entries, exam_type)
                if picked and picked[3] > latest_entry[0]:
                    latest_entry = (picked[3], picked[0])
                cfg_max, cfg_pass = config.get((sid, exam_type), (None, None))
                recorded_total = picked[2] if picked else None
                max_marks = cfg_max if cfg_max is not None else _num(recorded_total)
                scored = _num(picked[1]) if picked else None
                absent = bool(picked) and picked[1] is None
                parts[exam_type] = {
                    "max": _num(max_marks) if max_marks is not None else 0,
                    "scored": scored,
                    "result": _result(scored, cfg_pass, absent),
                    "entered": bool(picked),
                    "absent": absent,
                }

            ext, internal = parts[EXTERNAL], parts[INTERNAL]
            total_max = (ext["max"] or 0) + (internal["max"] or 0)

            # a part with Max 0 (e.g. no theory paper) counts as passed 0 / 0
            for part in (ext, internal):
                if part["max"] == 0 and not part["entered"]:
                    part["scored"], part["result"] = 0, "P"

            complete = all(p["scored"] is not None or p["absent"] for p in (ext, internal))
            any_absent = ext["absent"] or internal["absent"]
            total_scored = (
                (ext["scored"] or 0) + (internal["scored"] or 0) if complete else None
            )
            if not complete:
                total_result = ""
            elif any_absent:
                total_result = "A"
            else:
                total_result = "P" if ext["result"] == "P" and internal["result"] == "P" else "F"

            out.append({
                "subjectId": sid,
                "year": _year_number(year_desc),
                "priority": priority,
                "subject": (subject_name or "").upper(),
                "theory": {k: ext[k] for k in ("max", "scored", "result")},
                "internal": {k: internal[k] for k in ("max", "scored", "result")},
                "total": {
                    "max": total_max,
                    "scored": total_scored,
                    "words": _words(total_scored),
                    "result": total_result,
                },
            })

        out.sort(key=lambda r: (int(r["year"]) if str(r["year"]).isdigit() else 99,
                                r["priority"] or 0, r["subject"]))

        results = [r["total"]["result"] for r in out]
        overall = "" if not results or "" in results else ("PASS" if all(x == "P" for x in results) else "FAIL")

        chosen = latest_entry[1]
        year, month = chosen[:4], int(chosen[5:7]) if len(chosen) >= 7 else 0
        label = f"{_MONTHS[month - 1]} {year}" if 1 <= month <= 12 else chosen

        # show the exam as it was picked in Marks Management (Exam Schedule label, e.g. AUG-SEPT 2027);
        # arrear attempts are saved on the day they are entered, so they never decide the month
        try:
            schedule_cursor = conn.cursor()  # the first cursor is already closed
            schedule_cursor.execute("SELECT exam_month, exam_year FROM tbl_exam_month_year")
            schedule = schedule_cursor.fetchall()
            schedule_cursor.close()
        except Exception:
            schedule = []
        for day in sorted({str(r[4])[:10] for r in marks if r[4]}, reverse=True):
            if len(day) < 7 or not day[5:7].isdigit() or not 1 <= int(day[5:7]) <= 12:
                continue
            abbr = _MONTHS[int(day[5:7]) - 1][:3]
            found = next((f"{str(n).strip().upper()} {y}" for n, y in schedule
                          if str(y) == day[:4] and str(n).strip()[:3].upper() == abbr), None)
            if found:
                label = found
                break

        return jsonify({
            "student": student,
            "sessions": [],
            "examDate": chosen,
            "examLabel": label,
            "subjects": out,
            "overall": overall,
        })
    except Exception as exc:
        return jsonify({"error": f"Could not generate the marksheet: {exc}"}), 400
    finally:
        conn.close()