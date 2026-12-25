
"use strict";

// ============================================
// DIGITAL ATTENDANCE SYSTEM
// Hutatma Rajguru Mahavidyalaya
// Class 11th | Division C | Science
// ============================================

// STORAGE

const STUDENT_KEY = "students";
const RECORD_KEY = "attendanceRecords";

function loadData(key, fallback) {
    try {
        const value = localStorage.getItem(key);
        return value ? JSON.parse(value) : fallback;
    } catch (error) {
        console.error("Storage loading error:", error);
        return fallback;
    }
}

let students = loadData(STUDENT_KEY, []);
let records = loadData(RECORD_KEY, {});

if (!Array.isArray(students)) students = [];

if (!records || typeof records !== "object" || Array.isArray(records)) {
    records = {};
}

// Keep old student IDs and attendance records.
// Add roll numbers to older student records when needed.
students = students.map((student, index) => ({
    id: String(student.id || Date.now() + index),
    name: String(student.name || "Unnamed Student"),
    rollNumber: String(student.rollNumber || index + 1)
}));

function saveData() {
    try {
        localStorage.setItem(STUDENT_KEY, JSON.stringify(students));
        localStorage.setItem(RECORD_KEY, JSON.stringify(records));
        return true;
    } catch (error) {
        alert("Unable to save data. Please download a backup and check browser storage.");
        console.error(error);
        return false;
    }
}

saveData();


// ============================================
// ELEMENTS
// ============================================

const $ = id => document.getElementById(id);

const studentForm = $("studentForm");
const studentName = $("studentName");
const studentRoll = $("studentRoll");
const editStudentId = $("editStudentId");

const attendanceDate = $("attendanceDate");
const studentList = $("studentList");
const attendanceList = $("attendanceList");
const searchStudent = $("searchStudent");


// ============================================
// DATE FUNCTIONS
// ============================================

function getToday() {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

attendanceDate.value = getToday();


// ============================================
// STUDENT MANAGEMENT
// ============================================

studentForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const name = studentName.value.trim();
    const roll = studentRoll.value.trim();
    const editingId = editStudentId.value;

    if (!name || !roll) {
        alert("Please enter student name and roll number.");
        return;
    }

    const duplicateName = students.some(student =>
        student.name.toLowerCase() === name.toLowerCase() &&
        student.id !== editingId
    );

    const duplicateRoll = students.some(student =>
        student.rollNumber.toLowerCase() === roll.toLowerCase() &&
        student.id !== editingId
    );

    if (duplicateName) {
        alert("This student name already exists.");
        return;
    }

    if (duplicateRoll) {
        alert("This roll number already exists.");
        return;
    }

    if (editingId) {
        const student = students.find(s => s.id === editingId);

        if (student) {
            student.name = name;
            student.rollNumber = roll;
        }
    } else {
        students.push({
            id: Date.now().toString() + Math.random().toString(16).slice(2),
            name,
            rollNumber: roll
        });
    }

    if (!saveData()) return;

    resetStudentForm();
    renderAll();
});

function editStudent(id) {
    const student = students.find(s => s.id === id);
    if (!student) return;

    editStudentId.value = student.id;
    studentName.value = student.name;
    studentRoll.value = student.rollNumber;

    $("studentFormTitle").textContent = "Edit Student";
    $("cancelEditBtn").hidden = false;

    $("students").scrollIntoView({ behavior: "smooth" });
}

function resetStudentForm() {
    studentForm.reset();
    editStudentId.value = "";

    $("studentFormTitle").textContent = "Add New Student";
    $("cancelEditBtn").hidden = true;
}

$("cancelEditBtn").addEventListener("click", resetStudentForm);

function deleteStudent(id) {
    const student = students.find(s => s.id === id);
    if (!student) return;

    if (!confirm(`Delete ${student.name}? Their attendance history will also be deleted.`)) {
        return;
    }

    students = students.filter(s => s.id !== id);

    Object.keys(records).forEach(date => {
        delete records[date][id];

        if (Object.keys(records[date]).length === 0) {
            delete records[date];
        }
    });

    if (!saveData()) return;

    renderAll();
}


// ============================================
// ATTENDANCE
// ============================================

function markAttendance(id, status) {
    const date = attendanceDate.value;

    if (!date) {
        alert("Please select an attendance date.");
        return;
    }

    if (!records[date]) {
        records[date] = {};
    }

    records[date][id] = status;

    if (!saveData()) return;

    renderAll();
}

function markAllPresent() {
    const date = attendanceDate.value;

    if (!date) {
        alert("Please select a date.");
        return;
    }

    if (students.length === 0) {
        alert("Add students first.");
        return;
    }

    if (!confirm("Mark all students as Present for this date?")) {
        return;
    }

    if (!records[date]) records[date] = {};

    students.forEach(student => {
        records[date][student.id] = "Present";
    });

    if (!saveData()) return;

    renderAll();
}

$("markAllBtn").addEventListener("click", markAllPresent);

attendanceDate.addEventListener("change", renderAll);


// ============================================
// SAFE ELEMENT CREATION
// ============================================

function makeButton(text, className, callback) {
    const button = document.createElement("button");

    button.type = "button";
    button.textContent = text;
    button.className = className;
    button.addEventListener("click", callback);

    return button;
}


// ============================================
// STUDENT LIST
// ============================================

function renderStudents() {
    studentList.innerHTML = "";

    const search = searchStudent.value.trim().toLowerCase();

    const filtered = students.filter(student =>
        student.name.toLowerCase().includes(search) ||
        student.rollNumber.toLowerCase().includes(search)
    );

    filtered.sort((a, b) =>
        a.rollNumber.localeCompare(b.rollNumber, undefined, {
            numeric: true
        })
    );

    filtered.forEach(student => {
        const row = document.createElement("tr");

        const rollCell = document.createElement("td");
        rollCell.textContent = student.rollNumber;

        const nameCell = document.createElement("td");
        nameCell.textContent = student.name;

        const actionCell = document.createElement("td");
        const actions = document.createElement("div");

        actions.className = "action-buttons";

        actions.append(
            makeButton("Edit", "edit-btn", () => editStudent(student.id)),
            makeButton("Delete", "delete-btn", () => deleteStudent(student.id))
        );

        actionCell.appendChild(actions);

        row.append(rollCell, nameCell, actionCell);

        studentList.appendChild(row);
    });

    $("emptyMessage").style.display =
        filtered.length === 0 ? "block" : "none";
}

searchStudent.addEventListener("input", renderStudents);


// ============================================
// ATTENDANCE LIST
// ============================================

function renderAttendance() {
    attendanceList.innerHTML = "";

    const date = attendanceDate.value;
    const daily = records[date] || {};

    let present = 0;
    let absent = 0;
    let unmarked = 0;

    students.forEach(student => {
        const status = daily[student.id] || "Not marked";

        if (status === "Present") present++;
        else if (status === "Absent") absent++;
        else unmarked++;

        const row = document.createElement("tr");

        const rollCell = document.createElement("td");
        rollCell.textContent = student.rollNumber;

        const nameCell = document.createElement("td");
        nameCell.textContent = student.name;

        const statusCell = document.createElement("td");
        statusCell.textContent = status;
        statusCell.className =
            status === "Present" ? "status-text status-present" :
            status === "Absent" ? "status-text status-absent" :
            "status-text status-unmarked";

        const actionCell = document.createElement("td");
        const actions = document.createElement("div");

        actions.className = "action-buttons";

        const presentBtn = makeButton(
            "Present",
            "present-btn" + (status === "Present" ? " marked" : ""),
            () => markAttendance(student.id, "Present")
        );

        const absentBtn = makeButton(
            "Absent",
            "absent-btn" + (status === "Absent" ? " marked" : ""),
            () => markAttendance(student.id, "Absent")
        );

        actions.append(presentBtn, absentBtn);
        actionCell.appendChild(actions);

        row.append(rollCell, nameCell, statusCell, actionCell);

        attendanceList.appendChild(row);
    });

    $("attendanceEmpty").style.display =
        students.length === 0 ? "block" : "none";

    $("presentCount").textContent = present;
    $("absentCount").textContent = absent;
    $("totalCount").textContent = students.length;

    $("attendancePercentage").textContent =
        students.length
            ? ((present / students.length) * 100).toFixed(1) + "%"
            : "0%";

    $("presentCount2").textContent = present;
    $("absentCount2").textContent = absent;
    $("unmarkedCount").textContent = unmarked;
}


// ============================================
// HISTORY
// ============================================

function updateHistory() {
    const history = $("historyDate");
    const selectedDate = attendanceDate.value;

    history.innerHTML = "";

    const defaultOption = document.createElement("option");
    defaultOption.value = "";
    defaultOption.textContent = "Select saved date";

    history.appendChild(defaultOption);

    Object.keys(records).sort().reverse().forEach(date => {
        const option = document.createElement("option");

        option.value = date;
        option.textContent = date;

        history.appendChild(option);
    });

    history.value = records[selectedDate] ? selectedDate : "";
}

$("historyDate").addEventListener("change", function() {
    if (this.value) {
        attendanceDate.value = this.value;
        renderAll();
    }
});


// ============================================
// REPORT OPTIONS
// ============================================

function updateStudentOptions() {
    const select = $("reportStudent");
    const previous = select.value;

    select.innerHTML = "";

    const option = document.createElement("option");
    option.value = "";
    option.textContent = "Select student";

    select.appendChild(option);

    students.forEach(student => {
        const item = document.createElement("option");

        item.value = student.id;
        item.textContent =
            `${student.rollNumber} - ${student.name}`;

        select.appendChild(item);
    });

    if (students.some(s => s.id === previous)) {
        select.value = previous;
    }
}


// ============================================
// MONTHLY REPORT
// ============================================

function monthlyReport(month) {
    let present = 0;
    let absent = 0;

    const dailyResults = [];

    Object.keys(records).sort().forEach(date => {
        if (!date.startsWith(month)) return;

        const day = records[date];

        let dayPresent = 0;
        let dayAbsent = 0;

        Object.values(day).forEach(status => {
            if (status === "Present") {
                present++;
                dayPresent++;
            }

            if (status === "Absent") {
                absent++;
                dayAbsent++;
            }
        });

        dailyResults.push({
            date,
            present: dayPresent,
            absent: dayAbsent
        });
    });

    const total = present + absent;

    return {
        present,
        absent,
        total,
        percentage: total
            ? ((present / total) * 100).toFixed(1)
            : "0.0",
        dailyResults
    };
}

$("monthlyReportBtn").addEventListener("click", function() {
    const month = $("reportMonth").value;

    if (!month) {
        alert("Please select a month.");
        return;
    }

    const report = monthlyReport(month);
    const result = $("monthlyReportResult");

    result.innerHTML = "";

    const heading = document.createElement("h3");
    heading.textContent = `Monthly Report: ${month}`;

    const summary = document.createElement("p");
    summary.textContent =
        `Present: ${report.present} | Absent: ${report.absent} | Total marked: ${report.total}`;

    const percentage = document.createElement("h3");
    percentage.textContent =
        `Attendance: ${report.percentage}%`;

    result.append(heading, summary, percentage);

    if (report.dailyResults.length === 0) {
        const empty = document.createElement("p");
        empty.textContent = "No records found for this month.";
        result.appendChild(empty);
        return;
    }

    const table = document.createElement("table");
    const head = document.createElement("tr");

    ["Date", "Present", "Absent"].forEach(value => {
        const th = document.createElement("th");
        th.textContent = value;
        head.appendChild(th);
    });

    table.appendChild(head);

    report.dailyResults.forEach(day => {
        const row = document.createElement("tr");

        [day.date, day.present, day.absent].forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        table.appendChild(row);
    });

    result.appendChild(table);
});


// ============================================
// INDIVIDUAL STUDENT REPORT
// ============================================

$("studentReportBtn").addEventListener("click", function() {
    const id = $("reportStudent").value;

    if (!id) {
        alert("Please select a student.");
        return;
    }

    const student = students.find(s => s.id === id);

    if (!student) return;

    let present = 0;
    let absent = 0;

    const dates = [];

    Object.keys(records).sort().forEach(date => {
        const status = records[date][id];

        if (status === "Present") {
            present++;
            dates.push(`${date}: Present`);
        }

        if (status === "Absent") {
            absent++;
            dates.push(`${date}: Absent`);
        }
    });

    const total = present + absent;

    const percentage = total
        ? ((present / total) * 100).toFixed(1)
        : "0.0";

    const result = $("studentReportResult");

    result.innerHTML = "";

    const heading = document.createElement("h3");
    heading.textContent = student.name;

    const roll = document.createElement("p");
    roll.textContent = "Roll Number: " + student.rollNumber;

    const summary = document.createElement("p");
    summary.textContent =
        `Present: ${present} | Absent: ${absent} | Total marked: ${total}`;

    const percent = document.createElement("h3");
    percent.textContent = `Attendance: ${percentage}%`;

    result.append(heading, roll, summary, percent);

    const history = document.createElement("div");

    dates.forEach(item => {
        const p = document.createElement("p");
        p.textContent = item;
        history.appendChild(p);
    });

    result.appendChild(history);
});


// ============================================
// BACKUP DOWNLOAD
// ============================================

function downloadFile(filename, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = filename;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

$("backupBtn").addEventListener("click", function() {
    const backup = {
        application: "Digital Attendance System",
        version: 2,
        exportedAt: new Date().toISOString(),
        students,
        records
    };

    downloadFile(
        `attendance-backup-${getToday()}.json`,
        JSON.stringify(backup, null, 2),
        "application/json"
    );
});


// ============================================
// RESTORE BACKUP
// ============================================

$("restoreBtn").addEventListener("click", async function() {
    const file = $("restoreFile").files[0];

    if (!file) {
        alert("Please select a backup file first.");
        return;
    }

    try {
        const text = await file.text();
        const backup = JSON.parse(text);

        if (
            !backup ||
            !Array.isArray(backup.students) ||
            !backup.records ||
            typeof backup.records !== "object" ||
            Array.isArray(backup.records)
        ) {
            throw new Error("Invalid backup structure.");
        }

        const restoredStudents = backup.students.map((student, index) => {
            if (
                !student ||
                typeof student.name !== "string" ||
                !String(student.name).trim()
            ) {
                throw new Error("Invalid student information.");
            }

            return {
                id: String(student.id || Date.now() + index),
                name: String(student.name).trim(),
                rollNumber: String(student.rollNumber || index + 1)
            };
        });

        const ids = new Set();

        for (const student of restoredStudents) {
            if (ids.has(student.id)) {
                throw new Error("Duplicate student IDs in backup.");
            }
            ids.add(student.id);
        }

        const restoredRecords = {};

        for (const [date, day] of Object.entries(backup.records)) {
            if (
                !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
                !day ||
                typeof day !== "object" ||
                Array.isArray(day)
            ) {
                throw new Error("Invalid attendance record.");
            }

            restoredRecords[date] = {};

            for (const [id, status] of Object.entries(day)) {
                if (
                    !ids.has(id) ||
                    !["Present", "Absent"].includes(status)
                ) {
                    throw new Error("Invalid student attendance information.");
                }

                restoredRecords[date][id] = status;
            }
        }

        if (!confirm(
            "Restoring will replace the current student and attendance data. Have you downloaded a backup of your current data?"
        )) {
            return;
        }

        const oldStudents = students;
        const oldRecords = records;

        students = restoredStudents;
        records = restoredRecords;

        if (!saveData()) {
            students = oldStudents;
            records = oldRecords;
            return;
        }

        resetStudentForm();
        renderAll();

        $("restoreFile").value = "";

        alert("Backup restored successfully!");

    } catch (error) {
        alert("Unable to restore backup: " + error.message);
    }
});


// ============================================
// CSV EXPORT
// ============================================

$("csvBtn").addEventListener("click", function() {
    const rows = [
        ["Date", "Roll Number", "Student Name", "Attendance"]
    ];

    Object.keys(records).sort().forEach(date => {
        students.forEach(student => {
            const status =
                records[date][student.id] || "Not marked";

            rows.push([
                date,
                student.rollNumber,
                student.name,
                status
            ]);
        });
    });

    const csv = rows.map(row =>
        row.map(value =>
            `"${String(value).replace(/"/g, '""')}"`
        ).join(",")
    ).join("\r\n");

    downloadFile(
        `attendance-report-${getToday()}.csv`,
        "\uFEFF" + csv,
        "text/csv;charset=utf-8"
    );
});


// ============================================
// PRINT REPORT
// ============================================

$("printBtn").addEventListener("click", function() {
    window.print();
});


// ============================================
// DARK / LIGHT MODE
// ============================================

const themeBtn = $("themeBtn");

function applyTheme(theme) {
    document.body.classList.toggle("dark", theme === "dark");

    themeBtn.textContent =
        theme === "dark" ? "☀️ Light Mode" : "🌙 Dark Mode";
}

const savedTheme = localStorage.getItem("attendanceTheme") || "light";

applyTheme(savedTheme);

themeBtn.addEventListener("click", function() {
    const newTheme =
        document.body.classList.contains("dark") ? "light" : "dark";

    localStorage.setItem("attendanceTheme", newTheme);
    applyTheme(newTheme);
});


// ============================================
// NAVIGATION
// ============================================

document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", function() {
        document.querySelectorAll(".nav-link").forEach(item =>
            item.classList.remove("active")
        );

        this.classList.add("active");
    });
});


// ============================================
// MAIN RENDER
// ============================================

function renderAll() {
    renderStudents();
    renderAttendance();
    updateHistory();
    updateStudentOptions();
}

renderAll();

// ============================================
// END OF APPLICATION
// ============================================
