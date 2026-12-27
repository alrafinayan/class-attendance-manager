// Core logic for Class Attendance Manager (pure functions, unit-tested).
// Data model:
//   students:   [{id, name, roll}]
//   attendance: { "2026-12-27": { studentId: "present"|"absent"|"late" } }
(function (root) {
  const STATUSES = ["present", "absent", "late"];

  function validateStudent(student, existing) {
    const errors = [];
    if (!student || !String(student.name || "").trim()) errors.push("name is required");
    if (!student || !String(student.roll || "").trim()) errors.push("roll is required");
    if (student && existing.some((s) => String(s.roll) === String(student.roll) && s.id !== student.id)) {
      errors.push("roll " + student.roll + " already exists");
    }
    return errors;
  }

  function sortStudents(students) {
    return students.slice().sort((a, b) =>
      String(a.roll).localeCompare(String(b.roll), undefined, { numeric: true }));
  }

  function setStatus(attendance, date, studentId, status) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("date must be YYYY-MM-DD");
    if (!STATUSES.includes(status)) throw new Error("invalid status: " + status);
    const next = { ...attendance, [date]: { ...(attendance[date] || {}), [studentId]: status } };
    return next;
  }

  function markAllPresent(attendance, date, students) {
    const day = { ...(attendance[date] || {}) };
    students.forEach((s) => { day[s.id] = "present"; });
    return { ...attendance, [date]: day };
  }

  function daySummary(attendance, date, students) {
    const day = attendance[date] || {};
    const counts = { present: 0, absent: 0, late: 0, unmarked: 0 };
    students.forEach((s) => {
      if (day[s.id]) counts[day[s.id]]++;
      else counts.unmarked++;
    });
    return counts;
  }

  function datesInMonth(attendance, month) {
    return Object.keys(attendance).filter((d) => d.startsWith(month)).sort();
  }

  // Per-student monthly report. Late counts as present for the percentage
  // but is also reported separately.
  function monthlyReport(students, attendance, month) {
    const dates = datesInMonth(attendance, month);
    return sortStudents(students).map((s) => {
      let present = 0, absent = 0, late = 0;
      dates.forEach((d) => {
        const st = (attendance[d] || {})[s.id];
        if (st === "present") present++;
        else if (st === "absent") absent++;
        else if (st === "late") late++;
      });
      const marked = present + absent + late;
      return {
        id: s.id, name: s.name, roll: s.roll,
        present, absent, late, classDays: dates.length, marked,
        percent: marked ? Math.round(((present + late) / marked) * 100) : 0,
      };
    });
  }

  function lowAttendance(report, threshold) {
    return report.filter((r) => r.marked > 0 && r.percent < (threshold ?? 75));
  }

  function csvEscape(value) {
    const s = String(value == null ? "" : value);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function reportToCSV(report, month) {
    const rows = [["month", "roll", "name", "present", "late", "absent", "class_days", "attendance_percent"]];
    report.forEach((r) => rows.push([month, r.roll, r.name, r.present, r.late, r.absent, r.classDays, r.percent]));
    return rows.map((r) => r.map(csvEscape).join(",")).join("\n");
  }

  function registerToCSV(students, attendance, month) {
    const dates = datesInMonth(attendance, month);
    const rows = [["roll", "name", ...dates]];
    const symbol = { present: "P", absent: "A", late: "L" };
    sortStudents(students).forEach((s) => {
      rows.push([s.roll, s.name, ...dates.map((d) => symbol[(attendance[d] || {})[s.id]] || "-")]);
    });
    return rows.map((r) => r.map(csvEscape).join(",")).join("\n");
  }

  const api = { STATUSES, validateStudent, sortStudents, setStatus, markAllPresent, daySummary, datesInMonth, monthlyReport, lowAttendance, reportToCSV, registerToCSV, csvEscape };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.AttendanceLogic = api;
})(typeof window !== "undefined" ? window : globalThis);
