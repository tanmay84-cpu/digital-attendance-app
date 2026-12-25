
// ==========================================
// DIGITAL ATTENDANCE SYSTEM V2.0
// Hutatma Rajguru Mahavidyalaya
// 11th Science | Division C
// ==========================================

const STORAGE_KEY = "attendanceAppV2";

let appData = {
    students: [],
    records: {}
};

// ---------- DATA ----------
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
        console.error("Loading error:", error);
        alert("Unable to load saved data.");
    }
}

function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
}

function migrateOldData() {
    try {
        const oldStudents = JSON.parse(
            localStorage.getItem("students") || "[]"
        );
        const oldRecords = JSON.parse(
            localStorage.getItem("attendanceRecords") || "{}"
        );

        if (!Array.isArray(oldStudents) || !oldStudents.length) return;

        appData.students = oldStudents.map((student, index) => ({
            id: student.id || `student-${index + 1}`,
            name: student.name || "Unnamed Student",
            roll: student.roll || student.rollNumber || index + 1
        }));

        appData.records = oldRecords;
        saveData();
    } catch (error) {
        console.error("Migration error:", error);
    }
}

// ---------- HELPERS ----------
function el(id) {
    return document.getElementById(id);
}

function today() {
    const date = new Date();
    return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
        .toISOString().split("T")[0];
}

function safeText(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function downloadFile(content, filename, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ---------- NAVIGATION ----------
function setupNavigation() {
    const buttons = document.querySelectorAll(".nav-btn");
    const pages = document.querySelectorAll(".page");
    const title = el("pageTitle");

    buttons.forEach(button => {
        button.addEventListener("click", () => {
            const pageId = button.dataset.page;
            const target = el(pageId);

            if (!target || !target.classList.contains("page")) {
                console.error("Missing page:", pageId);
                return;
            }

            pages.forEach(page => page.classList.remove("active"));
            buttons.forEach(btn => btn.classList.remove("active"));

            target.classList.add("active");
            button.classList.add("active");

            if (title) {
                title.textContent = button.textContent.trim();
            }

            if (pageId === "student-reports") {
                loadStudentReportOptions();
            }

            if (pageId === "dashboard") {
                updateDashboard();
            }

            el("sidebar")?.classList.remove("open");
        });
    });
}

// ---------- MOBILE MENU ----------
function setupMobileMenu() {
    el("menuToggle")?.addEventListener("click", () => {
        el("sidebar")?.classList.toggle("open");
    });
}

// ---------- STUDENTS ----------
function setupStudentForm() {
    const form = el("studentForm");
    if (!form) return;

    form.addEventListener("submit", event => {
        event.preventDefault();

        const name = el("studentName").value.trim();
        const roll = el("studentRoll").value.trim();

        if (!name || !roll) {
            alert("Enter student name and roll number.");
            return;
        }

        if (appData.students.some(s =>
            String(s.roll) === String(roll)
        )) {
            alert("Roll number already exists.");
            return;
        }

        appData.students.push({
            id: "student-" + Date.now() + "-" +
                Math.random().toString(36).slice(2, 7),
            name,
            roll
        });

        saveData();
        form.reset();
        refreshApp();
        alert("Student added successfully.");
    });
}

function displayStudents() {
    const list = el("studentList");
    if (!list) return;

    list.innerHTML = "";

    if (!appData.students.length) {
        list.textContent = "No students added yet.";
        return;
    }

    appData.students.forEach(student => {
        const row = document.createElement("div");
        row.className = "student-item";

        const details = document.createElement("span");
        details.textContent = `Roll ${student.roll} - ${student.name}`;

        const remove = document.createElement("button");
        remove.textContent = "Delete";

        remove.addEventListener("click", () => {
            if (!confirm(`Delete ${student.name}?`)) return;

            appData.students = appData.students.filter(
                s => s.id !== student.id
            );

            Object.values(appData.records).forEach(record => {
                delete record[student.id];
            });

            saveData();
            refreshApp();
        });

        row.append(details, remove);
        list.appendChild(row);
    });
}

function setupStudentSearch() {
    el("studentSearch")?.addEventListener("input", event => {
        const query = event.target.value.toLowerCase();

        document.querySelectorAll("#studentList .student-item")
            .forEach(row => {
                row.hidden = !row.textContent.toLowerCase()
                    .includes(query);
            });
    });
}

// ---------- ATTENDANCE ----------
function displayAttendance() {
    const list = el("attendanceList");
    const dateInput = el("attendanceDate");

    if (!list || !dateInput) return;

    if (!dateInput.value) dateInput.value = today();

    const date = dateInput.value;

    if (!appData.records[date]) {
        appData.records[date] = {};
    }

    const record = appData.records[date];
    list.innerHTML = "";

    if (!appData.students.length) {
        list.textContent = "Add students before marking attendance.";
        return;
    }

    appData.students.forEach(student => {
        const row = document.createElement("div");
        row.className = "attendance-item";

        const name = document.createElement("span");
        name.textContent = `${student.roll}. ${student.name}`;

        const select = document.createElement("select");

        [
            ["", "Select status"],
            ["Present", "Present"],
            ["Absent", "Absent"]
        ].forEach(([value, label]) => {
            const option = document.createElement("option");
            option.value = value;
            option.textContent = label;
            select.appendChild(option);
        });

        select.value = record[student.id] || "";

        select.addEventListener("change", () => {
            record[student.id] = select.value;
            saveData();
            updateDashboard();
            displayDailyReport();
        });

        row.append(name, select);
        list.appendChild(row);
    });
}

function setupAttendanceDate() {
    const dateInput = el("attendanceDate");
    if (!dateInput) return;

    dateInput.value = dateInput.value || today();
    dateInput.addEventListener("change", displayAttendance);
}

// ---------- DASHBOARD ----------
function updateDashboard() {
    const record = appData.records[today()] || {};

    const total = appData.students.length;
    const present = appData.students.filter(
        s => record[s.id] === "Present"
    ).length;
    const absent = appData.students.filter(
        s => record[s.id] === "Absent"
    ).length;

    const percentage = total
        ? Math.round(present / total * 100)
        : 0;

    if (el("totalStudents")) el("totalStudents").textContent = total;
    if (el("presentToday")) el("presentToday").textContent = present;
    if (el("absentToday")) el("absentToday").textContent = absent;
    if (el("attendancePercentage")) {
        el("attendancePercentage").textContent = percentage + "%";
    }
}

// ---------- INDIVIDUAL REPORTS ----------
function loadStudentReportOptions() {
    const select = el("report-student");
    if (!select) return;

    const previous = select.value;
    select.innerHTML = '<option value="">Select a student</option>';

    appData.students.forEach(student => {
        const option = document.createElement("option");
        option.value = student.id;
        option.textContent = `${student.roll} - ${student.name}`;
        select.appendChild(option);
    });

    if (appData.students.some(s => s.id === previous)) {
        select.value = previous;
    }

    displayStudentReport();
}

function displayStudentReport() {
    const select = el("report-student");
    const result = el("student-report-result");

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
        ? (present / total * 100).toFixed(1)
        : "0.0";

    result.innerHTML = `
        <h3>${safeText(student.name)}</h3>
        <p>Roll Number: ${safeText(student.roll)}</p>
        <p>Present Days: ${present}</p>
        <p>Absent Days: ${absent}</p>
        <p>Total Marked Days: ${total}</p>
        <h3>Attendance: ${percentage}%</h3>
    `;
}

function setupStudentReports() {
    el("report-student")?.addEventListener(
        "change",
        displayStudentReport
    );
}

// ---------- DAILY REPORT ----------
function setupDailyReport() {
    const input = el("historyDate");
    if (!input) return;

    input.value = input.value || today();
    input.addEventListener("change", displayDailyReport);
    displayDailyReport();
}

function displayDailyReport() {
    const date = el("historyDate")?.value;
    const result = el("dailyReportResult");

    if (!date || !result) return;

    const record = appData.records[date] || {};
    let present = 0;
    let absent = 0;
    let unmarked = 0;

    appData.students.forEach(student => {
        if (record[student.id] === "Present") present++;
        else if (record[student.id] === "Absent") absent++;
        else unmarked++;
    });

    result.textContent =
        `Present: ${present} | Absent: ${absent} | Not marked: ${unmarked}`;
}

// ---------- CSV EXPORT ----------
function exportCSV() {
    const rows = [
        ["Date", "Roll Number", "Student Name", "Status"]
    ];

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

    const csv = "\uFEFF" + rows.map(row =>
        row.map(value =>
            `"${String(value).replace(/"/g, '""')}"`
        ).join(",")
    ).join("\r\n");

    downloadFile(csv, "attendance-report.csv", "text/csv;charset=utf-8");
}

// ---------- BACKUP ----------
function backupData() {
    downloadFile(
        JSON.stringify(appData, null, 2),
        "attendance-backup.json",
        "application/json"
    );
}

function restoreData(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();

    reader.onload = () => {
        try {
            const restored = JSON.parse(reader.result);

            if (!Array.isArray(restored.students) ||
                !restored.records ||
                typeof restored.records !== "object" ||
                Array.isArray(restored.records)) {
                throw new Error("Invalid backup");
            }

            if (!confirm("Replace current data with this backup?")) return;

            appData = restored;
            saveData();
            refreshApp();
            alert("Backup restored successfully.");
        } catch (error) {
            alert("Invalid backup file.");
        }

        event.target.value = "";
    };

    reader.readAsText(file);
}

// ---------- THEME ----------
function setupTheme() {
    if (localStorage.getItem("attendanceTheme") === "dark") {
        document.body.classList.add("dark");
    }

    el("darkModeToggle")?.addEventListener("click", () => {
        document.body.classList.toggle("dark");

        localStorage.setItem(
            "attendanceTheme",
            document.body.classList.contains("dark")
                ? "dark" : "light"
        );
    });
}

// ---------- CLEAR DATA ----------
function setupClearData() {
    el("clearDataBtn")?.addEventListener("click", () => {
        if (!confirm("Delete all app data? Download a backup first.")) return;

        appData = { students: [], records: {} };
        saveData();
        refreshApp();
        alert("App data cleared.");
    });
}

// ---------- BUTTONS ----------
function setupButtons() {
    el("exportCSV")?.addEventListener("click", exportCSV);
    el("backupBtn")?.addEventListener("click", backupData);
    el("restoreInput")?.addEventListener("change", restoreData);
}

// ---------- REFRESH ----------
function refreshApp() {
    displayStudents();
    displayAttendance();
    updateDashboard();
    loadStudentReportOptions();
    displayDailyReport();
}

// ---------- START ----------
document.addEventListener("DOMContentLoaded", () => {
    loadData();

    setupNavigation();
    setupMobileMenu();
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

