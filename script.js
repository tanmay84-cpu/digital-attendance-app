// =====================================
// DIGITAL ATTENDANCE SYSTEM
// Hutatma Rajguru Mahavidyalaya
// Class: 11th | Division: C
// =====================================

// Load saved data
let students = JSON.parse(
    localStorage.getItem("students") || "[]"
);

let records = JSON.parse(
    localStorage.getItem("attendanceRecords") || "{}"
);

// HTML Elements
const studentForm = document.getElementById("studentForm");
const studentName = document.getElementById("studentName");
const studentList = document.getElementById("studentList");
const attendanceDate = document.getElementById("attendanceDate");
const historyDate = document.getElementById("historyDate");

// Today's date
function getToday() {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

attendanceDate.value = getToday();

// Save data
function saveData() {
    localStorage.setItem("students", JSON.stringify(students));

    localStorage.setItem(
        "attendanceRecords",
        JSON.stringify(records)
    );
}

// =====================================
// ADD STUDENT
// =====================================

studentForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const name = studentName.value.trim();

    if (!name) return;

    const alreadyExists = students.some(
        student => student.name.toLowerCase() === name.toLowerCase()
    );

    if (alreadyExists) {
        alert("Student already exists!");
        return;
    }

    students.push({
        id: Date.now().toString() + Math.random().toString(16).slice(2),
        name: name
    });

    saveData();

    studentName.value = "";

    renderStudents();
});

// =====================================
// MARK ATTENDANCE
// =====================================

function markAttendance(id, status) {

    const date = attendanceDate.value;

    if (!date) {
        alert("Please select attendance date!");
        return;
    }

    if (!records[date]) {
        records[date] = {};
    }

    records[date][id] = status;

    saveData();

    renderStudents();
}

// =====================================
// DELETE STUDENT
// =====================================

function deleteStudent(id) {

    if (!confirm("Are you sure you want to delete this student?")) {
        return;
    }

    students = students.filter(
        student => student.id !== id
    );

    Object.keys(records).forEach(date => {

        delete records[date][id];

        if (Object.keys(records[date]).length === 0) {
            delete records[date];
        }

    });

    saveData();

    renderStudents();
}

// =====================================
// ATTENDANCE HISTORY
// =====================================

function updateHistory() {

    const selected = attendanceDate.value;

    historyDate.innerHTML =
        '<option value="">Select saved date</option>';

    Object.keys(records)
        .sort()
        .reverse()
        .forEach(date => {

            const option = document.createElement("option");

            option.value = date;
            option.textContent = date;

            historyDate.appendChild(option);

        });

    historyDate.value = records[selected] ? selected : "";
}

historyDate.addEventListener("change", function() {

    if (this.value) {

        attendanceDate.value = this.value;

        renderStudents();

    }

});

attendanceDate.addEventListener("change", renderStudents);

// =====================================
// DISPLAY STUDENTS
// =====================================

function renderStudents() {

    const date = attendanceDate.value;

    const dailyRecords = records[date] || {};

    studentList.innerHTML = "";

    let present = 0;
    let absent = 0;

    students.forEach(student => {

        const status = dailyRecords[student.id] || "Not marked";

        if (status === "Present") present++;

        if (status === "Absent") absent++;

        const row = document.createElement("div");

        row.className = "student";

        // Student Name
        const name = document.createElement("span");

        name.className = "student-name";

        name.textContent = student.name;

        // Attendance Status
        const statusText = document.createElement("span");

        statusText.textContent = status;

        statusText.style.color =
            status === "Present" ? "green" :
            status === "Absent" ? "red" : "#64748b";

        // Present Button
        const presentBtn = document.createElement("button");

        presentBtn.textContent = "Present";

        presentBtn.className = "present-btn";

        if (status === "Present") {
            presentBtn.classList.add("marked");
        }

        presentBtn.onclick = () =>
            markAttendance(student.id, "Present");

        // Absent Button
        const absentBtn = document.createElement("button");

        absentBtn.textContent = "Absent";

        absentBtn.className = "absent-btn";

        if (status === "Absent") {
            absentBtn.classList.add("marked");
        }

        absentBtn.onclick = () =>
            markAttendance(student.id, "Absent");

        // Delete Button
        const deleteBtn = document.createElement("button");

        deleteBtn.textContent = "Delete";

        deleteBtn.className = "delete-btn";

        deleteBtn.onclick = () =>
            deleteStudent(student.id);

        row.append(
            name,
            statusText,
            presentBtn,
            absentBtn,
            deleteBtn
        );

        studentList.appendChild(row);

    });

    // Daily Statistics
    document.getElementById("presentCount").textContent = present;

    document.getElementById("absentCount").textContent = absent;

    document.getElementById("totalCount").textContent = students.length;

    document.getElementById("emptyMessage").style.display =
        students.length === 0 ? "block" : "none";

    // Daily Attendance Percentage
    const percentage = students.length > 0
        ? (present / students.length) * 100
        : 0;

    document.getElementById("attendancePercentage").textContent =
        percentage.toFixed(1) + "%";

    updateHistory();

}

// =====================================
// SEARCH STUDENT
// =====================================

const searchStudent = document.getElementById("searchStudent");

if (searchStudent) {

    searchStudent.addEventListener("input", function() {

        const search = this.value.toLowerCase();

        document.querySelectorAll(".student").forEach(row => {

            const name = row
                .querySelector(".student-name")
                .textContent
                .toLowerCase();

            row.style.display =
                name.includes(search) ? "flex" : "none";

        });

    });

}

// =====================================
// INDIVIDUAL STUDENT REPORT
// =====================================

function getStudentPercentage(studentId) {

    let presentDays = 0;
    let totalDays = 0;

    Object.values(records).forEach(day => {

        if (day[studentId] === "Present" ||
            day[studentId] === "Absent") {

            totalDays++;

            if (day[studentId] === "Present") {
                presentDays++;
            }

        }

    });

    if (totalDays === 0) return 0;

    return (presentDays / totalDays) * 100;

}

// =====================================
// MONTHLY ATTENDANCE REPORT
// =====================================

function monthlyReport(month) {

    let present = 0;
    let absent = 0;

    Object.entries(records).forEach(([date, day]) => {

        if (date.startsWith(month)) {

            Object.values(day).forEach(status => {

                if (status === "Present") present++;

                if (status === "Absent") absent++;

            });

        }

    });

    const total = present + absent;

    const percentage = total > 0
        ? (present / total) * 100
        : 0;

    return {
        present,
        absent,
        total,
        percentage: percentage.toFixed(1)
    };

}

// =====================================
// START APPLICATION
// =====================================

renderStudents();

// =====================================
// MONTHLY REPORT DISPLAY
// =====================================

const reportMonth = document.getElementById("reportMonth");
const monthlyReportBtn = document.getElementById("monthlyReportBtn");
const monthlyReportResult = document.getElementById("monthlyReportResult");

monthlyReportBtn.addEventListener("click", function() {

    const month = reportMonth.value;

    if (!month) {
        alert("Please select a month!");
        return;
    }

    const report = monthlyReport(month);

    monthlyReportResult.innerHTML = `
        <h3>Monthly Report: ${month}</h3>
        <p>Present: ${report.present}</p>
        <p>Absent: ${report.absent}</p>
        <p>Total Marked: ${report.total}</p>
        <h3>Attendance: ${report.percentage}%</h3>
    `;

});


// =====================================
// INDIVIDUAL STUDENT REPORT
// =====================================

const reportStudent = document.getElementById("reportStudent");
const studentReportBtn = document.getElementById("studentReportBtn");
const studentReportResult = document.getElementById("studentReportResult");

function updateStudentOptions() {

    reportStudent.innerHTML =
        '<option value="">Select student</option>';

    students.forEach(student => {

        const option = document.createElement("option");

        option.value = student.id;
        option.textContent = student.name;

        reportStudent.appendChild(option);

    });

}

studentReportBtn.addEventListener("click", function() {

    const id = reportStudent.value;

    if (!id) {
        alert("Please select a student!");
        return;
    }

    const student = students.find(s => s.id === id);

    if (!student) return;

    let present = 0;
    let absent = 0;

    Object.values(records).forEach(day => {

        if (day[id] === "Present") present++;
        if (day[id] === "Absent") absent++;

    });

    const total = present + absent;

    const percentage = total > 0
        ? ((present / total) * 100).toFixed(1)
        : "0.0";

    studentReportResult.innerHTML = `
        <h3>${student.name}</h3>
        <p>Present Days: ${present}</p>
        <p>Absent Days: ${absent}</p>
        <p>Total Marked Days: ${total}</p>
        <h3>Attendance Percentage: ${percentage}%</h3>
    `;

});


// Update student options whenever students are displayed
const originalRenderStudents = renderStudents;

renderStudents = function() {
    originalRenderStudents();
    updateStudentOptions();
};

updateStudentOptions();

// =====================================
// END OF PROGRAM
// =====================================