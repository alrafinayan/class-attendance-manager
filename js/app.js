// Class Attendance Manager UI: student list, daily marking, monthly
// report with low-attendance warnings, CSV exports. localStorage backed.
(function () {
  const L = window.AttendanceLogic;
  const $ = (id) => document.getElementById(id);
  const KEY = "attendance-manager-data";

  let data;
  try { data = JSON.parse(localStorage.getItem(KEY)); } catch { data = null; }
  if (!data || !Array.isArray(data.students)) {
    data = {
      className: "Class Six — Section A",
      students: [
        { id: "s1", name: "Ayesha Rahman", roll: "1" },
        { id: "s2", name: "Rahim Uddin", roll: "2" },
        { id: "s3", name: "Tanvir Hasan", roll: "3" },
      ],
      attendance: {},
    };
  }
  const save = () => localStorage.setItem(KEY, JSON.stringify(data));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const today = () => new Date().toISOString().slice(0, 10);

  function renderMarking() {
    const date = $("date").value || today();
    const day = data.attendance[date] || {};
    const counts = L.daySummary(data.attendance, date, data.students);
    $("day-summary").textContent =
      `${date}: ${counts.present} present · ${counts.late} late · ${counts.absent} absent · ${counts.unmarked} unmarked`;
    const box = $("mark-list");
    box.innerHTML = data.students.length ? "" : "<p class='hint'>Add students below first.</p>";
    L.sortStudents(data.students).forEach((s) => {
      const row = document.createElement("div");
      row.className = "mark-row";
      row.innerHTML = `<span class="who"><strong>${esc(s.roll)}.</strong> ${esc(s.name)}</span>`;
      L.STATUSES.forEach((status) => {
        const b = document.createElement("button");
        b.textContent = status[0].toUpperCase() + status.slice(1);
        b.className = "status " + status + (day[s.id] === status ? " active" : "");
        b.onclick = () => {
          data.attendance = L.setStatus(data.attendance, date, s.id, status);
          save(); renderMarking(); renderReport();
        };
        row.appendChild(b);
      });
      box.appendChild(row);
    });
  }

  function renderStudents() {
    const box = $("student-list");
    box.innerHTML = "";
    L.sortStudents(data.students).forEach((s) => {
      const row = document.createElement("div");
      row.className = "student-row";
      row.innerHTML = `<span><strong>${esc(s.roll)}.</strong> ${esc(s.name)}</span>`;
      const del = document.createElement("button");
      del.textContent = "✕"; del.className = "del"; del.title = "Remove student";
      del.onclick = () => {
        if (!confirm("Remove " + s.name + "? Their attendance history stays in exports already downloaded.")) return;
        data.students = data.students.filter((x) => x.id !== s.id);
        save(); renderAll();
      };
      row.appendChild(del);
      box.appendChild(row);
    });
  }

  function renderReport() {
    const month = $("month").value || today().slice(0, 7);
    const report = L.monthlyReport(data.students, data.attendance, month);
    const low = new Set(L.lowAttendance(report, 75).map((r) => r.id));
    const tbody = $("report-body");
    tbody.innerHTML = report.map((r) =>
      `<tr class="${low.has(r.id) ? "low" : ""}">
         <td>${esc(r.roll)}</td><td>${esc(r.name)}${low.has(r.id) ? " ⚠️" : ""}</td>
         <td>${r.present}</td><td>${r.late}</td><td>${r.absent}</td>
         <td>${r.classDays}</td><td><strong>${r.percent}%</strong></td>
       </tr>`).join("") || "<tr><td colspan='7'>No students yet.</td></tr>";
    $("report-note").textContent = low.size
      ? `⚠️ ${low.size} student(s) below 75% attendance in ${month}.`
      : `All marked students are at or above 75% in ${month}.`;
  }

  function renderAll() {
    $("class-name").value = data.className;
    renderMarking(); renderStudents(); renderReport(); save();
  }

  function download(name, text) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
    a.download = name; a.click();
    URL.revokeObjectURL(a.href);
  }

  $("add-student").onclick = () => {
    const student = { id: "s" + Math.random().toString(36).slice(2, 10), name: $("name").value.trim(), roll: $("roll").value.trim() };
    const errors = L.validateStudent(student, data.students);
    if (errors.length) { $("student-error").textContent = errors.join("; "); return; }
    $("student-error").textContent = "";
    data.students.push(student);
    $("name").value = ""; $("roll").value = "";
    renderAll();
    $("name").focus();
  };

  $("bulk-add").onclick = () => {
    const lines = $("bulk").value.split("\n").map((l) => l.trim()).filter(Boolean);
    let added = 0, skipped = 0;
    lines.forEach((line) => {
      const m = line.match(/^(\S+)[\s,.-]+(.+)$/);
      const student = m
        ? { id: "s" + Math.random().toString(36).slice(2, 10), roll: m[1], name: m[2].trim() }
        : { id: "s" + Math.random().toString(36).slice(2, 10), roll: String(data.students.length + 1), name: line };
      if (L.validateStudent(student, data.students).length) skipped++;
      else { data.students.push(student); added++; }
    });
    $("bulk").value = "";
    $("student-error").textContent = `Added ${added} student(s)` + (skipped ? `, skipped ${skipped} (duplicate roll or invalid).` : ".");
    renderAll();
  };

  $("mark-all").onclick = () => {
    data.attendance = L.markAllPresent(data.attendance, $("date").value || today(), data.students);
    save(); renderMarking(); renderReport();
  };

  $("export-report").onclick = () => {
    const month = $("month").value || today().slice(0, 7);
    download(`attendance-report-${month}.csv`, L.reportToCSV(L.monthlyReport(data.students, data.attendance, month), month));
  };
  $("export-register").onclick = () => {
    const month = $("month").value || today().slice(0, 7);
    download(`attendance-register-${month}.csv`, L.registerToCSV(data.students, data.attendance, month));
  };

  $("class-name").onchange = () => { data.className = $("class-name").value; save(); };
  $("date").onchange = renderMarking;
  $("month").onchange = renderReport;
  $("date").value = today();
  $("month").value = today().slice(0, 7);
  renderAll();
})();
