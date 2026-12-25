
// ==========================================
// DIGITAL ATTENDANCE SYSTEM V2.0
// Hutatma Rajguru Mahavidyalaya
// Class: 11th | Division: C | Science
// ==========================================

const STORAGE_KEY = "attendanceAppV2";

// ---------- DATA ----------
let appData = {
    students: [],
    records: {}
};

function loadData() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
            const parsed = JSON.parse(saved);
            appData.students = Array.isArray(parsed.students)
                ? parsed.students : [];
            appData.records = parsed.records || {};
        } else {
            migrateOldData();
        }
    } catch (error) {
        console.error("Data loading error:", error);
    }
}

function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
}

function migrateOldData() {
    const oldStudents = JSON.parse(
        localStorage.getItem("students") || "[]"
    );
    const oldRecords = JSON.parse(
        localStorage.getItem("attendanceRecords") || "{}"
    );

    if (oldStudents.length) {
        appData.students = oldStudents.map((student, index) => ({
            id: student.id || `student-${index + 1}`,
            name: student.name || "Unnamed Student",
            roll: student.roll || student.rollNumber || index + 1
        }));

        appData.records = oldRecords;
        saveData();
    }
}

// ---------- HELPERS ----------
function getToday() {
    const date = new Date();
    const offset = date.getTimezoneOffset();
    return new Date(date.getTime() - offset * 60000)
        .toISOString().split("T")[0];
}

function getElement(id) {
    return document.getElementById(id);
}

function showMessage(message) {
    alert(message);
}

function getRecord(date) {
    if (!appData.records[date]) {
        appData.records[date] = {};
    }
    return appData.records[date];
}

// ---------- NAVIGATION ----------
function setupNavigation() {
    const buttons = document.querySelectorAll(".nav-btn");

    buttons.forEach(button => {
        button.addEventListener("click", () => {
            const pageId = button.dataset.page;
            const target = getElement(pageId);

            if (!target) {
                console.error("Page not found:", pageId);
                return;
            }

            document.querySelectorAll(".page").forEach(page => {
                page.classList.remove("active");
            });

            buttons.forEach(btn => btn.classList.remove("active"));

            target.classList.add("active");
            button.classList.add("active");

            if (pageId === "student-reports") {
                loadStudentReportOptions();
            }

            if (pageId === "dashboard") {
                updateDashboard();
            }
        });
    });
}

// ---------- STUDENT MANAGEMENT ----------
function setupStudentForm() {
    const form = getElement("studentForm");
    if (!form) return;

    form.addEventListener("submit", event => {
        event.preventDefault();

        const name = getElement("studentName")?.value.trim();
        const rollInput = getElement("studentRoll");
        const roll = rollInput?.value.trim();

        if (!name) {
            showMessage("Enter student name.");
            return;
        }

        if (appData.students.some(s =>
            String(s.roll) === String(roll) && roll
        )) {
            showMessage("This roll number already exists.");
            return;
        }

        appData.students.push({
            id: "student-" + Date.now(),
            name,
            roll: roll || appData.students.length + 1
        });

        saveData();
        form.reset();
        displayStudents();
        displayAttendance();
        updateDashboard();
        showMessage("Student added successfully.");
    });
}

function displayStudents() {
    const list = getElement("studentList");
    if (!list) return;

    list.innerHTML = "";

    appData.students.forEach(student => {
        const item = document.createElement("div");
        item.className = "student-item";

        const details = document.createElement("span");
        details.textContent = `Roll ${student.roll} - ${student.name}`;

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.addEventListener("click", () => {
            if (!confirm(`Delete ${student.name}?`)) return;

            appData.students = appData.students.filter(
                s => s.id !== student.id
            );

            Object.values(appData.records).forEach(record => {
                delete record[student.id];
            });

            saveData();
            displayStudents();
            displayAttendance();
            updateDashboard();
        });

        item.append(details, deleteButton);
        list.appendChild(item);
    });
}

function setupStudentSearch() {
    const search = getElement("studentSearch");
    if (!search) return;

    search.addEventListener("input", () => {
        const query = search.value.toLowerCase();

        document.querySelectorAll("#studentList .student-item")
            .forEach(item => {
                item.hidden = !item.textContent.toLowerCase()
                    .includes(query);
            });
    });
}

// ---------- DAILY ATTENDANCE ----------
function displayAttendance() {
    const list = getElement("attendanceList");
    if (!list) return;

    const dateInput = getElement("attendanceDate");
    if (!dateInput) return;

    if (!dateInput.value) dateInput.value = getToday();

    const date = dateInput.value;
    const record = getRecord(date);

    list.innerHTML = "";

    appData.students.forEach(student => {
        const row = document.createElement("div");
        row.className = "attendance-item";

        const name = document.createElement("span");
        name.textContent = `${student.roll}. ${student.name}`;

        const select = document.createElement("select");

        [
            { value: "", label: "Select status" },
            { value: "Present", label: "Present" },
            { value: "Absent", label: "Absent" }
        ].forEach(optionData => {
            const option = document.createElement("option");
            option.value = optionData.value;
            option.textContent = optionData.label;
            select.appendChild(option);
        });

        select.value = record[student.id] || "";

        select.addEventListener("change", () => {
            record[student.id] = select.value;
            saveData();
            updateDashboard();
        });

        row.append(name, select);
        list.appendChild(row);
    });
}

function setupAttendanceDate() {
    const dateInput = getElement("attendanceDate");
    if (!dateInput) return;

    if (!dateInput.value) dateInput.value = getToday();

    dateInput.addEventListener("change", displayAttendance);
}

// ---------- DASHBOARD ----------
function updateDashboard() {
    const today = getToday();
    const record = appData.records[today] || {};

    const total = appData.students.length;
    const present = appData.students.filter(
        student => record[student.id] === "Present"
    ).length;
    const absent = appData.students.filter(
        student => record[student.id] === "Absent"
    ).length;

    const percentage = total
        ? Math.round((present / total) * 100)
        : 0;

    setText("totalStudents", total);
    setText("presentToday", present);
    setText("absentToday", absent);
    setText("attendancePercentage", percentage + "%");
}

function setText(id, value) {
    const element = getElement(id);
    if (element) element.textContent = value;
}

// ---------- STUDENT REPORTS ----------
function loadStudentReportOptions() {
    const select = getElement("report-student");
    if (!select) return;

    const previousValue = select.value;
    select.innerHTML = "";

    const firstOption = document.createElement("option");
    firstOption.value = "";
    firstOption.textContent = "Select a student";
    select.appendChild(firstOption);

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
    const select = getElement("report-student");
    const result = getElement("student-report-result");

    if (!select || !result) return;

    const student = appData.students.find(
        s => s.id === select.value
    );

    if (!student) {
        result.textContent = "Select a student to view their report.";
        return;
    }

    let present = 0;
    let absent = 0;

    Object.values(appData.records).forEach(record => {
        if (record[student.id] === "Present") present++;
        if (record[student.id] === "Absent") absent++;
    });

    const total = present + absent;
    const percentage = total
        ? ((present / total) * 100).toFixed(1)
        : "0.0";

    result.innerHTML = `
        <h3>${escapeHTML(student.name)}</h3>
        <p>Roll Number: ${escapeHTML(student.roll)}</p>
        <p>Present Days: ${present}</p>
        <p>Absent Days: ${absent}</p>
        <p>Total Marked Days: ${total}</p>
        <h3>Attendance: ${percentage}%</h3>
    `;
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

function setupStudentReports() {
    const select = getElement("report-student");
    if (select) {
        select.addEventListener("change", displayStudentReport);
    }
}

// ---------- DAILY REPORT ----------
function setupDailyReport() {
    const dateInput = getElement("historyDate");
    if (!dateInput) return;

    if (!dateInput.value) dateInput.value = getToday();

    dateInput.addEventListener("change", displayDailyReport);
    displayDailyReport();
}

function displayDailyReport() {
    const date = getElement("historyDate")?.value;
    const result = getElement("dailyReportResult");
    if (!date || !result) return;

    const record = appData.records[date] || {};
    let present = 0;
    let absent = 0;

    appData.students.forEach(student => {
        if (record[student.id] === "Present") present++;
        if (record[student.id] === "Absent") absent++;
    });

    result.textContent =
        `Date: ${date} | Present: ${present} | Absent: ${absent}`;
}

// ---------- CSV EXPORT ----------
function exportCSV() {
    const rows = [["Date", "Roll Number", "Student Name", "Status"]];

    Object.entries(appData.records).forEach(([date, record]) => {
        appData.students.forEach(student => {
            rows.push([
                date,
                student.roll,
                student.name,
                record[student.id] || "Not marked"
            ]);
        });
    });

    const csv = rows.map(row =>
        row.map(value =>
            `"${String(value).replace(/"/g, '""')}"`
        ).join(",")
    ).join("\n");

    downloadFile(
        "\uFEFF" + csv,
        "attendance-report.csv",
        "text/csv;charset=utf-8;"
    );
}

// ---------- JSON BACKUP ----------
function backupData() {
    downloadFile(
        JSON.stringify(appData, null, 2),
        "attendance-backup.json",
        "application/json"
    );
}

function restoreData(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();

    reader.onload = () => {
        try {
            const restored = JSON.parse(reader.result);

            if (!Array.isArray(restored.students) ||
                typeof restored.records !== "object" ||
                restored.records === null) {
                throw new Error("Invalid backup format");
            }

            if (!confirm("Restore this backup? Current app data will be replaced.")) {
                return;
            }

            appData = restored;
            saveData();
            refreshApp();
            showMessage("Backup restored successfully.");
        } catch (error) {
            showMessage("Invalid backup file.");
        }
    };

    reader.readAsText(file);
}

function downloadFile(content, filename, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;
    link.click();

    URL.revokeObjectURL(url);
}

// ---------- DARK MODE ----------
function setupTheme() {
    const button = getElement("darkModeToggle");
    const savedTheme = localStorage.getItem("attendanceTheme");

    if (savedTheme === "dark") {
        document.body.classList.add("dark");
    }

    if (button) {
        button.addEventListener("click", () => {
            document.body.classList.toggle("dark");

            localStorage.setItem(
                "attendanceTheme",
                document.body.classList.contains("dark")
                    ? "dark" : "light"
            );
        });
    }
}

// ---------- CLEAR DATA ----------
function setupClearData() {
    const button = getElement("clearDataBtn");
    if (!button) return;

    button.addEventListener("click", () => {
        if (!confirm("Delete all attendance app data? Make a backup first.")) {
            return;
        }

        appData = { students: [], records: {} };
        saveData();
        refreshApp();
        showMessage("App data cleared.");
    });
}

// ---------- BUTTON CONNECTIONS ----------
function setupButtons() {
    getElement("exportCSV")?.addEventListener("click", exportCSV);
    getElement("backupBtn")?.addEventListener("click", backupData);

    getElement("restoreInput")?.addEventListener("change", restoreData);
}

// ---------- REFRESH ----------
function refreshApp() {
    displayStudents();
    displayAttendance();
    updateDashboard();
    loadStudentReportOptions();
    displayDailyReport();
}

// ---------- START APP ----------
document.addEventListener("DOMContentLoaded", () => {
    loadData();

    setupNavigation();
    setupStudentForm();
    setupStudentSearch();
    setupAttendanceDate();
    setupStudentReports();
    setupDailyReport();
    setupTheme();
    setupClearData();
    setupButtons();

    refreshApp();
});


