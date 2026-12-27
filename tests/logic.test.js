const { test } = require("node:test");
const assert = require("node:assert");
const L = require("../js/logic.js");

const students = [
  { id: "s2", name: "Rahim Uddin", roll: "2" },
  { id: "s1", name: "Ayesha Rahman", roll: "1" },
  { id: "s10", name: "Tanvir Hasan", roll: "10" },
];

test("validateStudent requires name/roll and unique roll", () => {
  assert.deepStrictEqual(L.validateStudent({ name: "Karim", roll: "3" }, students), []);
  assert.ok(L.validateStudent({ name: "", roll: "3" }, students).length);
  assert.ok(L.validateStudent({ name: "Karim", roll: "1" }, students).some((e) => e.includes("already exists")));
});

test("sortStudents orders rolls numerically (1, 2, 10)", () => {
  assert.deepStrictEqual(L.sortStudents(students).map((s) => s.roll), ["1", "2", "10"]);
});

test("setStatus is immutable and validates input", () => {
  const before = {};
  const after = L.setStatus(before, "2026-12-27", "s1", "present");
  assert.deepStrictEqual(before, {});
  assert.strictEqual(after["2026-12-27"].s1, "present");
  assert.throws(() => L.setStatus({}, "27-12-2026", "s1", "present"));
  assert.throws(() => L.setStatus({}, "2026-12-27", "s1", "sleepy"));
});

test("daySummary counts present/absent/late/unmarked", () => {
  let att = L.markAllPresent({}, "2026-12-27", students);
  att = L.setStatus(att, "2026-12-27", "s2", "absent");
  att = L.setStatus(att, "2026-12-27", "s10", "late");
  assert.deepStrictEqual(L.daySummary(att, "2026-12-27", students),
    { present: 1, absent: 1, late: 1, unmarked: 0 });
  assert.strictEqual(L.daySummary(att, "2026-12-28", students).unmarked, 3);
});

test("monthlyReport computes percentages, late counting as present", () => {
  let att = {};
  att = L.setStatus(att, "2026-12-01", "s1", "present");
  att = L.setStatus(att, "2026-12-02", "s1", "late");
  att = L.setStatus(att, "2026-12-03", "s1", "absent");
  att = L.setStatus(att, "2026-12-04", "s1", "present");
  att = L.setStatus(att, "2026-11-30", "s1", "absent"); // other month, ignored
  const report = L.monthlyReport(students, att, "2026-12");
  const ayesha = report.find((r) => r.id === "s1");
  assert.deepStrictEqual(
    { present: ayesha.present, late: ayesha.late, absent: ayesha.absent, classDays: ayesha.classDays, percent: ayesha.percent },
    { present: 2, late: 1, absent: 1, classDays: 4, percent: 75 }
  );
  assert.strictEqual(L.lowAttendance(report, 80).length, 1);
});

test("CSV exports include headers, symbols and escaping", () => {
  let att = L.setStatus({}, "2026-12-01", "s1", "present");
  const report = L.monthlyReport(students, att, "2026-12");
  const csv = L.reportToCSV(report, "2026-12");
  assert.ok(csv.startsWith("month,roll,name,present,late,absent,class_days,attendance_percent"));
  assert.ok(csv.includes("2026-12,1,Ayesha Rahman,1,0,0,1,100"));
  const register = L.registerToCSV(students, att, "2026-12");
  assert.ok(register.split("\n")[0] === "roll,name,2026-12-01");
  assert.ok(register.includes("1,Ayesha Rahman,P"));
  assert.ok(register.includes("2,Rahim Uddin,-"));
});
