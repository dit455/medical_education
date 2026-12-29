"""A student's current Year is worked out from the semesters he has COMPLETED.

Every student starts in Year 1 (whatever the Year of Admission is). A student moves to the next
Year after finishing both semesters of the Year he is in. A semester is finished when the
student has External marks entered (a pass, a fail or Absent - it is the attempt that counts) for
every subject of that semester that has an External division. A student who failed a subject is
still promoted; the failed subject stays as an arrear.
"""

import re

CHUNK = 500


def _year_numbers(cursor):
    """{year_id: 1, 2, 3 ...} from the name in tbl_year_master ('Year 1', 'Year 2' ...)."""
    cursor.execute("SELECT year_id, year_desc FROM tbl_year_master WHERE status_ = 1")
    out = {}
    for year_id, desc in cursor.fetchall():
        m = re.search(r"\d+", str(desc or ""))
        out[year_id] = int(m.group()) if m else year_id
    return out


def _course_structure(cursor, course_id, year_no):
    """[(year_id, [set of course_subject_id of each semester], ...)] ordered Year 1, Year 2 ..."""
    cursor.execute(
        """SELECT m.course_subject_id, m.year_id, m.sem_id
           FROM tbl_course_subject_map m
           JOIN tbl_subject_marks sm ON sm.course_subject_id = m.course_subject_id AND sm.exam_type_id = 2
           WHERE m.course_id = %s AND (m.status_ IS NULL OR m.status_ = 1)""", (course_id,))
    years = {}
    for subject_id, year_id, sem_id in cursor.fetchall():
        years.setdefault(year_id, {}).setdefault(sem_id, set()).add(subject_id)
    return sorted(((y, list(sems.values())) for y, sems in years.items()), key=lambda t: year_no.get(t[0], t[0]))


def year_ids_for(cursor, students):
    """students = [(student_id, course_id, stored_year_id), ...]  ->  {student_id: current year_id}.
    The stored year is kept when the course has no External setup to count semesters from."""
    result = {sid: stored for sid, _, stored in students}
    if not students:
        return result
    try:
        year_no = _year_numbers(cursor)
        by_course = {}
        for sid, course_id, stored in students:
            by_course.setdefault(course_id, []).append((sid, stored))
        for course_id, members in by_course.items():
            structure = _course_structure(cursor, course_id, year_no)
            if not structure:
                continue
            subjects = sorted({s for _, sems in structure for sem in sems for s in sem})
            done = {}
            ids = [sid for sid, _ in members]
            for i in range(0, len(ids), CHUNK):
                part = ids[i:i + CHUNK]
                cursor.execute(
                    "SELECT DISTINCT student_id, subject_id FROM tbl_student_marks WHERE exam_type_id = 2 "
                    "AND student_id IN (" + ",".join(["%s"] * len(part)) + ") "
                    "AND subject_id IN (" + ",".join(["%s"] * len(subjects)) + ")",
                    tuple(part) + tuple(subjects))
                for sid, subject_id in cursor.fetchall():
                    done.setdefault(sid, set()).add(subject_id)
            for sid, _stored in members:
                mine = done.get(sid, set())
                current = structure[-1][0]  # finished every year -> stays in the last Year
                for year_id, sems in structure:
                    if not all(sem <= mine for sem in sems):
                        current = year_id
                        break
                result[sid] = current
    except Exception:
        pass  # never block the student lists because of this lookup
    return result


def not_promoted_reasons(cursor, course_id, target_year_id, students, limit=8):
    """Why students are NOT in `target_year_id` yet - used for the message shown on screen.

    students = [(student_id, reg_no, name, stored_year_id)] of the students that are not in the
    target Year. Returns {"noSetup": bool, "waiting": [{regNo, name, year, missing: [subject names]}]}
      noSetup : the target Year has no subject with an External division, so nobody can move into it
      waiting : students still in an earlier Year, with the subjects that still need External marks
    """
    out = {"noSetup": False, "waiting": []}
    try:
        year_no = _year_numbers(cursor)
        structure = _course_structure(cursor, course_id, year_no)
        if not structure:
            return out
        order = [year_id for year_id, _ in structure]
        if target_year_id not in order:
            out["noSetup"] = True
            return out
        target_no = year_no.get(target_year_id, target_year_id)
        current = year_ids_for(cursor, [(sid, course_id, stored) for sid, _, _, stored in students])
        waiting = [(sid, reg, name) for sid, reg, name, _ in students
                   if year_no.get(current.get(sid), current.get(sid)) < target_no][:limit]
        if not waiting:
            return out
        # every External subject of the Years that must be finished before the target Year
        before = {s for year_id, sems in structure
                  if year_no.get(year_id, year_id) < target_no for sem in sems for s in sem}
        if not before:
            return out
        ids = [sid for sid, _, _ in waiting]
        cursor.execute(
            "SELECT DISTINCT student_id, subject_id FROM tbl_student_marks WHERE exam_type_id = 2 "
            "AND student_id IN (" + ",".join(["%s"] * len(ids)) + ") "
            "AND subject_id IN (" + ",".join(["%s"] * len(before)) + ")",
            tuple(ids) + tuple(sorted(before)))
        done = {}
        for sid, subject_id in cursor.fetchall():
            done.setdefault(sid, set()).add(subject_id)
        cursor.execute(
            "SELECT m.course_subject_id, s.subject_desc FROM tbl_course_subject_map m "
            "JOIN tbl_subject_master s ON s.subject_id = m.subject_id "
            "WHERE m.course_subject_id IN (" + ",".join(["%s"] * len(before)) + ")",
            tuple(sorted(before)))
        names = {row[0]: row[1] for row in cursor.fetchall()}
        for sid, reg, name in waiting:
            missing = sorted(names.get(s, str(s)) for s in before - done.get(sid, set()))
            out["waiting"].append({
                "regNo": reg, "name": name,
                "year": year_no.get(current.get(sid), current.get(sid)),
                "missing": missing[:6],
            })
    except Exception:
        pass  # a message is a nice-to-have, never block the load
    return out