# Class Attendance Manager 📋

A digital class register for school and coaching-centre teachers. Mark attendance in seconds each morning, see a monthly report per student with low-attendance warnings, and export CSV files for official records — no paper register, no manual counting.

**Live demo:** https://alrafinayan.github.io/class-attendance-manager/

## Features

- **Daily marking** — Present / Late / Absent per student for any date, with a one-click "Mark all present" and a live day summary. Past days can be corrected anytime.
- **Student management** — add students one by one or bulk-paste a whole class list (`roll name` per line); duplicate rolls are rejected; students are always sorted by roll number (1, 2, 10 — numeric, not alphabetical).
- **Monthly report** — per student: present, late, absent, class days and attendance percentage (late counts as present but is shown separately). Students below 75% are highlighted with a warning.
- **Two CSV exports** — a summary report for guardians/office, and a full P/A/L register grid (one column per class day) like the traditional paper register, ready for Excel or Google Sheets.
- **Sample class included** — try it immediately; replace with your own students.
- **Private & offline** — all data in `localStorage`; no account, no server, no dependencies.

## How to run

Open `index.html` in any browser, or serve the folder:

```bash
npx serve .
```

## Project structure

```
index.html        Marking, monthly report and student management sections
css/style.css     Styling
js/logic.js       Pure register logic (validation, reports, CSV) — unit tested
js/app.js         UI wiring and localStorage
tests/            node:test suite
```

## Tests

```bash
node --test
```

Covers student validation and duplicate rolls, numeric roll sorting, immutable status updates, day summaries, monthly percentages with late handling, low-attendance detection, and both CSV formats.

## Author

Al Rafi Nayan — CSE student at United International University, Dhaka.

## License

MIT
