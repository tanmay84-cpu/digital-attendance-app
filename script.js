
/* =========================================
   DIGITAL ATTENDANCE SYSTEM V2.0
   Hutatma Rajguru Mahavidyalaya
   Class 11th Science | Division C
========================================= */

"use strict";

// ---------- DATA STORAGE ----------

const STORAGE_KEY = "attendanceAppV2";

let appData = {
    students: [],
    records: {}
};

function loadData() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
            const parsed = JSON.parse(saved);

            if (Array.isArray(parsed.students) &&
                parsed.records &&
                typeof parsed.records === "object") {
                appData = parsed;
            }
        }
    } catch (error) {
        alert("Unable to load saved data.");
    }
}

// ---------- OLD DATA MIGRATION ----------

function migrateOldData() {
    // Never overwrite existing V2 data
    if (localStorage.getItem(STORAGE_KEY)) return;

    try {
        const oldStudents = JSON.parse(
            localStorage.getItem("students") || "[]"
        );

        const oldRecords = JSON.parse(
            localStorage.getItem("attendanceRecords") || "{}"
        );

        if (!Array.isArray(oldStudents) ||
            !oldRecords ||
            typeof oldRecords !== "object" ||
            Array.isArray(oldRecords)) {
            return;
        }

        const migratedStudents = oldStudents.map((student, index) => ({
            id: String(student.id || `legacy-${index + 1}`),
            name: String(student.name || "").trim(),
            roll: String(
                student.roll || student.rollNumber || index + 1
            )
        }));

        const migratedRecords = {};

        Object.entries(oldRecords).forEach(([date, records]) => {
            if (!records || typeof records !== "object" ||
                Array.isArray(records)) return;

            migratedRecords[date] = {};

            Object.entries(records).forEach(([id, status]) => {
                if (status === "Present" || status === "Absent") {
                    migratedRecords[date][id] = status;
                }
            });
        });

        appData = {
            students: migratedStudents,
            records: migratedRecords
        };

        if (!saveData()) {
            appData = { students: [], records: {} };
            return;
        }

        console.log("Old attendance data migration completed.");

    } catch (error) {
        console.error("Migration failed:", error);
        appData = { students: [], records: {} };
    }
}


function saveData() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
        return true;
    } catch (error) {
        alert("Storage is full or unavailable. Download a backup.");
        return false;
    }
}

// ---------- ELEMENTS ----------

const $ = id => document.getElementById(id);

const studentForm = $("studentForm");
const studentName = $("studentName");
const studentRoll = $("studentRoll");
const studentList = $("studentList");
const attendanceDate = $("attendanceDate");
const historyDate = $("historyDate");

// ---------- DATE ----------

function getToday() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

attendanceDate.value = getToday();
historyDate.value = getToday();

// ---------- NAVIGATION ----------

document.querySelectorAll(".nav-btn").forEach(button => {
    button.addEventListener("click", () => {
        const page = button.dataset.page;

        document.querySelectorAll(".page").forEach(section => {
            section.classList.remove("active");
        });

        document.querySelectorAll(".nav-btn").forEach(nav => {
            nav.classList.remove("active");
        });

        $(page).classList.add("active");
        button.classList.add("active");

        $("page-title").textContent = button.textContent.trim();

        if (page === "dashboard") updateDashboard();
        if (page === "students") displayStudents();
        if (page === "attendance") displayAttendance();
    });
});

// ---------- STUDENT MANAGEMENT ----------

studentForm.addEventListener("submit", event => {
    event.preventDefault();

    const name = studentName.value.trim();
    const roll = studentRoll.value.trim();

    if (!name || !roll) return;

    const duplicate = appData.students.some(student =>
        student.roll.toLowerCase() === roll.toLowerCase()
    );

    if (duplicate) {
        alert("This roll number already exists.");
        return;
    }

    appData.students.push({
        id: crypto.randomUUID(),
        name,
        roll
    });

    if (!saveData()) {
        appData.students.pop();
        return;
    }

    studentForm.reset();
    displayStudents();
    updateDashboard();

    alert("Student added successfully!");
});

function displayStudents(search = "") {
    const filtered = appData.students.filter(student =>
        student.name.toLowerCase().includes(search.toLowerCase()) ||
        student.roll.toLowerCase().includes(search.toLowerCase())
    );

    studentList.replaceChildren();

    if (filtered.length === 0) {
        studentList.textContent = "No students found.";
        return;
    }

    filtered.forEach(student => {
        const item = document.createElement("div");

        const info = document.createElement("span");
        info.textContent = `${student.roll} - ${student.name}`;

        const remove = document.createElement("button");
        remove.textContent = "Delete";
        remove.type = "button";

        remove.addEventListener("click", () => {
            if (!confirm(`Delete ${student.name}?`)) return;

            appData.students = appData.students.filter(s =>
                s.id !== student.id
            );

            Object.keys(appData.records).forEach(date => {
                delete appData.records[date][student.id];
            });

            saveData();
            displayStudents();
            updateDashboard();
            displayAttendance();
        });

        item.append(info, remove);
        studentList.appendChild(item);
    });
}

$("student-search").addEventListener("input", event => {
    displayStudents(event.target.value);
});

// ---------- ATTENDANCE ----------

function displayAttendance() {
    const date = attendanceDate.value;
    const list = $("attendance-list");

    list.replaceChildren();

    if (!date) return;

    const todayRecords = appData.records[date] || {};

    if (appData.students.length === 0) {
        list.textContent = "Add students before marking attendance.";
        return;
    }

    appData.students.forEach(student => {
        const row = document.createElement("div");

        const label = document.createElement("label");
        label.textContent = `${student.roll} - ${student.name}`;

        const select = document.createElement("select");
        select.dataset.studentId = student.id;

        [
            ["", "Select Status"],
            ["Present", "Present"],
            ["Absent", "Absent"]
        ].forEach(([value, text]) => {
            const option = document.createElement("option");
            option.value = value;
            option.textContent = text;
            select.appendChild(option);
        });

        select.value = todayRecords[student.id] || "";

        row.append(label, select);
        list.appendChild(row);
    });
}

attendanceDate.addEventListener("change", displayAttendance);

$("save-attendance").addEventListener("click", () => {
    const date = attendanceDate.value;

    if (!date) {
        alert("Select a date first.");
        return;
    }

    const selects = document.querySelectorAll(
        "#attendance-list select"
    );

    if (selects.length === 0) {
        alert("No students available.");
        return;
    }

    if ([...selects].some(select => !select.value)) {
        alert("Please mark every student's attendance.");
        return;
    }

    const newRecord = {};

    selects.forEach(select => {
        newRecord[select.dataset.studentId] = select.value;
    });

    const previousRecord = appData.records[date];

    appData.records[date] = newRecord;

    if (!saveData()) {
        if (previousRecord) {
            appData.records[date] = previousRecord;
        } else {
            delete appData.records[date];
        }
        return;
    }

    alert("Attendance saved successfully!");
    updateDashboard();
});

// ---------- DASHBOARD ----------

function updateDashboard() {
    const date = getToday();
    const records = appData.records[date] || {};

    const present = appData.students.filter(student =>
        records[student.id] === "Present"
    ).length;

    const absent = appData.students.filter(student =>
        records[student.id] === "Absent"
    ).length;

    const marked = present + absent;

    $("total-students").textContent = appData.students.length;
    $("present-today").textContent = present;
    $("absent-today").textContent = absent;

    $("attendance-percentage").textContent =
        marked ? Math.round((present / marked) * 100) + "%" : "0%";
}

// ---------- REPORTS ----------

$("view-report").addEventListener("click", () => {
    const date = historyDate.value;
    const result = $("report-result");

    result.replaceChildren();

    if (!date) {
        alert("Select a report date.");
        return;
    }

    const records = appData.records[date] || {};

    let present = 0;
    let absent = 0;
    let unmarked = 0;

    appData.students.forEach(student => {
        const status = records[student.id];

        if (status === "Present") present++;
        else if (status === "Absent") absent++;
        else unmarked++;

        const row = document.createElement("p");
        row.textContent =
            `${student.roll} - ${student.name}: ${status || "Not marked"}`;

        result.appendChild(row);
    });

    const summary = document.createElement("h3");
    summary.textContent =
        `Present: ${present} | Absent: ${absent} | Not marked: ${unmarked}`;

    result.prepend(summary);
});

// ---------- CSV EXPORT ----------

$("export-csv").addEventListener("click", () => {
    const date = historyDate.value;

    if (!date) {
        alert("Select a date first.");
        return;
    }

    const records = appData.records[date] || {};

    const rows = [
        ["Roll Number", "Student Name", "Date", "Status"]
    ];

    appData.students.forEach(student => {
        rows.push([
            student.roll,
            student.name,
            date,
            records[student.id] || "Not marked"
        ]);
    });

    const csv = rows.map(row =>
        row.map(value =>
            `"${String(value).replace(/"/g, '""')}"`
        ).join(",")
    ).join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8;"
    });

    downloadFile(blob, `attendance-${date}.csv`);
});

// ---------- BACKUP ----------

$("backup-btn").addEventListener("click", () => {
    const blob = new Blob(
        [JSON.stringify(appData, null, 2)],
        { type: "application/json" }
    );

    downloadFile(blob, "attendance-backup.json");
});

function downloadFile(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;
    link.click();

    URL.revokeObjectURL(url);
}

// ---------- RESTORE ----------

$("restore-btn").addEventListener("click", async () => {
    const file = $("restore-file").files[0];

    if (!file) {
        alert("Choose a backup file first.");
        return;
    }

    if (!confirm("Restore backup? Current app data will be replaced.")) {
        return;
    }

    try {
        const data = JSON.parse(await file.text());

        const valid =
            data &&
            Array.isArray(data.students) &&
            data.records &&
            typeof data.records === "object" &&
            !Array.isArray(data.records) &&
            data.students.every(student =>
                student &&
                typeof student.id === "string" &&
                typeof student.name === "string" &&
                typeof student.roll === "string"
            ) &&
            Object.values(data.records).every(record =>
                record &&
                typeof record === "object" &&
                !Array.isArray(record) &&
                Object.values(record).every(status =>
                    status === "Present" || status === "Absent"
                )
            );

        if (!valid) {
            alert("Invalid backup file.");
            return;
        }

        const oldData = appData;
        appData = data;

        if (!saveData()) {
            appData = oldData;
            return;
        }

        displayStudents();
        displayAttendance();
        updateDashboard();

        alert("Backup restored successfully!");

    } catch (error) {
        alert("Unable to restore backup.");
    }
});

// ---------- DARK MODE ----------

$("theme-toggle").addEventListener("click", () => {
    document.body.classList.toggle("dark");

    const dark = document.body.classList.contains("dark");

    $("theme-toggle").textContent = dark ? "☀️" : "🌙";

    localStorage.setItem("attendanceTheme", dark ? "dark" : "light");
});

if (localStorage.getItem("attendanceTheme") === "dark") {
    document.body.classList.add("dark");
    $("theme-toggle").textContent = "☀️";
}

// ---------- CLEAR DATA ----------

$("clear-data").addEventListener("click", () => {
    if (!confirm("Are you sure? This will permanently delete all app data.")) {
        return;
    }

    if (!confirm("Please confirm once more before deleting everything.")) {
        return;
    }

    const oldData = appData;
    appData = { students: [], records: {} };

    if (!saveData()) {
        appData = oldData;
        return;
    }

    displayStudents();
    displayAttendance();
    updateDashboard();

    alert("All app data cleared.");
});


// ---------- INDIVIDUAL STUDENT REPORTS ----------

function loadStudentReportOptions() {
    const select = $("report-student");
    const previousValue = select.value;

    select.replaceChildren();

    const defaultOption = document.createElement("option");
    defaultOption.value = "";
    defaultOption.textContent = "Select a student";
    select.appendChild(defaultOption);

    appData.students.forEach(student => {
        const option = document.createElement("option");
        option.value = student.id;
        option.textContent = `${student.roll} - ${student.name}`;
        select.appendChild(option);
    });

    if (appData.students.some(s => s.id === previousValue)) {
        select.value = previousValue;
    }

    displayStudentReport();
}

function displayStudentReport() {
    const studentId = $("report-student").value;
    const result = $("student-report-result");

    result.replaceChildren();

    if (!studentId) {
        result.textContent = "Select a student to view their report.";
        return;
    }

    const student = appData.students.find(s => s.id === studentId);

    if (!student) return;

    let present = 0;
    let absent = 0;
    const monthly = {};

    Object.entries(appData.records).forEach(([date, records]) => {
        const status = records[studentId];

        if (status !== "Present" && status !== "Absent") return;

        if (status === "Present") present++;
        else absent++;

        const month = date.slice(0, 7);

        if (!monthly[month]) {
            monthly[month] = { present: 0, absent: 0 };
        }

        monthly[month][status.toLowerCase()]++;
    });

    const total = present + absent;
    const percentage = total
        ? ((present / total) * 100).toFixed(1)
        : "0.0";

    const heading = document.createElement("h3");
    heading.textContent = `${student.name} (${student.roll})`;

    const stats = document.createElement("div");

    [
        `Total Marked Days: ${total}`,
        `Present Days: ${present}`,
        `Absent Days: ${absent}`,
        `Attendance Percentage: ${percentage}%`
    ].forEach(text => {
        const p = document.createElement("p");
        p.textContent = text;
        stats.appendChild(p);
    });

    result.append(heading, stats);

    const monthlyHeading = document.createElement("h3");
    monthlyHeading.textContent = "Monthly Attendance History";
    monthlyHeading.style.marginTop = "20px";

    result.appendChild(monthlyHeading);

    Object.entries(monthly).sort().forEach(([month, data]) => {
        const totalMonth = data.present + data.absent;
        const percent = ((data.present / totalMonth) * 100).toFixed(1);

        const p = document.createElement("p");

        p.textContent =
            `${month}: Present ${data.present}, Absent ${data.absent}, Attendance ${percent}%`;

        result.appendChild(p);
    });

    if (total === 0) {
        const message = document.createElement("p");
        message.textContent = "No attendance records available yet.";
        result.appendChild(message);
    }
}

// Update when student is selected
$("report-student").addEventListener(
    "change",
    displayStudentReport
);

// ---------- STUDENT REPORT NAVIGATION ----------

document.querySelector('[data-page="student-reports"]')
    .addEventListener("click", loadStudentReportOptions);

// ---------- START APP ----------

migrateOldData();
loadData();
displayStudents();
displayAttendance();
updateDashboard();

console.log("Digital Attendance System V2.0 loaded successfully.");



   
