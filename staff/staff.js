
const $ = id => document.getElementById(id);

async function api(url, method = "GET", body = null) {
    const options = {
        method,
        credentials: "same-origin"
    };

    if (body !== null) {
        options.headers = { "Content-Type": "application/json" };
        options.body = JSON.stringify(body);
    }

    const response = await fetch(url, options);
    const data = await response.json().catch(() => ({}));

    if (!response.ok || data.success === false) {
        throw new Error(data.message || "Request failed");
    }

    return data;
}

function showMessage(id, message, error = false) {
    const el = $(id);
    if (!el) return;
    el.textContent = message;
    el.style.color = error ? "#dc2626" : "#15803d";
}

async function loadCourses() {
    const select = $("course");
    if (!select) return;

    const current = select.value;

    try {
        const data = await api("/api/courses");
        const courses = Array.isArray(data.courses) ? data.courses : [];

        select.innerHTML = "";

        const first = document.createElement("option");
        first.value = "";
        first.textContent = "Select Course";
        select.appendChild(first);

        courses.forEach(course => {
            const name = String(typeof course === "string" ? course : course?.name || "").trim();
            if (!name) return;

            const option = document.createElement("option");
            option.value = name;
            option.textContent = name;
            select.appendChild(option);
        });

        if (current && [...select.options].some(option => option.value === current)) {
            select.value = current;
        }

        console.log("Courses loaded:", courses.length, courses);
    } catch (error) {
        console.error("Course loading error:", error);
    }
}

function showPage(id) {
    const sections = ["login", "dashboard", "admission", "students", "attendance", "idCard"];

    sections.forEach(name => {
        const el = $(name);
        if (!el) return;

        el.classList.remove("active");
        el.style.display = name === id ? "block" : "none";
    });

    const current = $(id);
    if (current) current.classList.add("active");

    if (id === "admission") loadCourses();
    if (id === "students") loadStudents();
    if (id === "attendance") loadAttendance();
    if (id === "idCard") loadIDCard();
}

async function login(event) {
    event.preventDefault();

    try {
        const data = await api("/api/staff/login", "POST", {
            username: $("username").value.trim(),
            password: $("password").value
        });

        showMessage("loginMessage", data.message || "Login successful");

        await loadDashboard();
        showPage("dashboard");

    } catch (error) {
        showMessage("loginMessage", error.message, true);
    }
}

async function loadDashboard() {
    try {
        const data = await api("/api/staff/dashboard");
        const d = data.dashboard || data;

        if ($("staffName")) {
            $("staffName").textContent = d.name || d.staffName || "Staff";
        }

        if ($("totalStudents")) {
            $("totalStudents").textContent = d.totalStudents ?? 0;
        }

        if ($("pendingStudents")) {
            $("pendingStudents").textContent = d.pendingStudents ?? 0;
        }

        if ($("approvedStudents")) {
            $("approvedStudents").textContent = d.approvedStudents ?? 0;
        }

        if ($("attendanceRecords")) {
            $("attendanceRecords").textContent = d.attendanceRecords ?? 0;
        }

        // à¤œà¥à¤¨à¥à¤¯à¤¾ HTML ID à¤¸à¤¾à¤ à¥€ compatibility
        if ($("total")) $("total").textContent = d.totalStudents ?? 0;
        if ($("pending")) $("pending").textContent = d.pendingStudents ?? 0;
        if ($("approved")) $("approved").textContent = d.approvedStudents ?? 0;
        if ($("records")) $("records").textContent = d.attendanceRecords ?? 0;

    } catch (error) {
        showMessage("message", error.message, true);
    }
}

function flipStaffIDCard() {
    const card = $("idCardFlipper");
    if (card) card.classList.toggle("flipped");
}

async function loadIDCard() {
    try {
        const data = await api("/api/staff/dashboard");
        const d = data.dashboard || data;

        const staffCode = d.staffCode || d.staffId || "";

        $("idCardName").textContent = d.name || "Staff";
        $("idCardStaffId").textContent = staffCode;
        $("idCardMobile").textContent = d.mobile || "";

        $("idCardJoining").textContent = d.createdAt
            ? new Date(d.createdAt).toLocaleDateString("en-IN")
            : "Not available";

        $("idCardBackStaffId").textContent = staffCode;
        $("idCardBackName").textContent = d.name || "Staff";

        const photo = $("idCardPhoto");

        if (d.photo) {
            photo.src = d.photo;
            photo.alt = d.name || "Staff Photo";
        } else {
            photo.removeAttribute("src");
            photo.alt = "Photo not uploaded";
        }

        const qrBox = $("idCardQr");
        if (qrBox) {
            qrBox.innerHTML = "";

            const qrText = [
                "ONKAR COMPUTER IT INSTITUTE",
                "STAFF ID: " + staffCode,
                "STAFF NAME: " + (d.name || "Staff")
            ].join("\n");

            if (typeof QRCode !== "undefined") {
                new QRCode(qrBox, {
                    text: qrText,
                    width: 128,
                    height: 128,
                    colorDark: "#102a43",
                    colorLight: "#ffffff",
                    correctLevel: QRCode.CorrectLevel.M
                });
            } else {
                qrBox.textContent = "QR library unavailable. Check internet connection.";
            }
        }

        const flip = $("idCardFlipper");
        if (flip) flip.classList.remove("flipped");

    } catch (error) {
        alert(error.message);
    }
}
function fileData(file) {
    return new Promise((resolve, reject) => {
        if (!file) {
            resolve("");
            return;
        }

        const reader = new FileReader();

        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error("File could not be read."));

        reader.readAsDataURL(file);
    });
}

function getFile(id, oldName) {
    const byId = $(id);
    if (byId && byId.files && byId.files[0]) {
        return byId.files[0];
    }

    const form = $("admissionForm");
    const byName = form?.querySelector(`[name="${oldName}"]`);

    return byName?.files?.[0] || null;
}

function validateFile(file, label) {
    if (!file) {
        throw new Error(label + " à¤¨à¤¿à¤µà¤¡à¤£à¥‡ à¤†à¤µà¤¶à¥à¤¯à¤• à¤†à¤¹à¥‡.");
    }

    const maxSize = 2 * 1024 * 1024;

    if (file.size > maxSize) {
        throw new Error(label + " à¤šà¥€ à¤«à¤¾à¤‡à¤² 2 MB à¤ªà¥‡à¤•à¥à¤·à¤¾ à¤•à¤®à¥€ à¤…à¤¸à¤¾à¤µà¥€.");
    }

    const allowed = [
        "image/jpeg",
        "image/png",
        "image/webp",
        "application/pdf"
    ];

    if (!allowed.includes(file.type)) {
        throw new Error(label + " à¤¸à¤¾à¤ à¥€ JPG, PNG, WEBP à¤•à¤¿à¤‚à¤µà¤¾ PDF à¤«à¤¾à¤‡à¤² à¤¨à¤¿à¤µà¤¡à¤¾.");
    }
}

async function submitAdmission(event) {
    event.preventDefault();

    const form = $("admissionForm");

    try {
        const name = $("name")?.value.trim() ||
            form.querySelector('[name="name"]')?.value.trim();

        const fatherName = $("fatherName")?.value.trim() ||
            form.querySelector('[name="fatherName"]')?.value.trim();

        const mobile = $("mobile")?.value.trim() ||
            form.querySelector('[name="mobile"]')?.value.trim();

        const aadhaarNumber = $("aadhaarNumber")?.value.trim();

        const dob = $("dob")?.value ||
            form.querySelector('[name="dob"]')?.value;

        const gender = $("gender")?.value ||
            form.querySelector('[name="gender"]')?.value || "";

        const address = $("address")?.value.trim() ||
            form.querySelector('[name="address"]')?.value.trim() || "";

        const course = $("course")?.value ||
            form.querySelector('[name="course"]')?.value;

        if (!name || !fatherName) {
            throw new Error("Student Name à¤†à¤£à¤¿ Father Name à¤†à¤µà¤¶à¥à¤¯à¤• à¤†à¤¹à¥‡à¤¤.");
        }

        if (!/^[0-9]{10}$/.test(mobile || "")) {
            throw new Error("à¤¯à¥‹à¤—à¥à¤¯ 10 à¤…à¤‚à¤•à¥€ Mobile Number à¤Ÿà¤¾à¤•à¤¾.");
        }

        if (!/^[0-9]{12}$/.test(aadhaarNumber || "")) {
            throw new Error("à¤¯à¥‹à¤—à¥à¤¯ 12 à¤…à¤‚à¤•à¥€ Aadhaar Number à¤Ÿà¤¾à¤•à¤¾.");
        }

        if (!dob) {
            throw new Error("Date of Birth à¤¨à¤¿à¤µà¤¡à¤¾.");
        }

        if (!course) {
            throw new Error("Course à¤¨à¤¿à¤µà¤¡à¤¾.");
        }

        const photoFile = getFile("photoFile", "photoFile");
        const signatureFile = getFile("signatureFile", "signatureFile");
        const aadhaarFile = getFile("aadhaarFile", "aadhaarFile");
        const declarationFile = getFile("declarationFile", "declarationFile");

        validateFile(photoFile, "Student Photo");
        validateFile(signatureFile, "Student Signature");
        validateFile(aadhaarFile, "Aadhaar Card");
        validateFile(declarationFile, "Declaration / Consent Letter");

        const body = {
            name,
            fatherName,
            mobile,
            aadhaarNumber,
            dob,
            gender,
            address,
            course,

            photo: await fileData(photoFile),
            signature: await fileData(signatureFile),
            aadhaarDocument: await fileData(aadhaarFile),
            declarationDocument: await fileData(declarationFile)
        };

        const message = $("admissionMessage") ? "admissionMessage" : "admissionMsg";

        showMessage(message, "à¤•à¥ƒà¤ªà¤¯à¤¾ à¤¥à¤¾à¤‚à¤¬à¤¾... Admission Submit à¤¹à¥‹à¤¤ à¤†à¤¹à¥‡.");

        const data = await api("/api/staff/admissions", "POST", body);

        showMessage(
            message,
            data.message || "Admission Admin Approval à¤¸à¤¾à¤ à¥€ à¤ªà¤¾à¤ à¤µà¤²à¤¾ à¤†à¤¹à¥‡."
        );

        form.reset();

        await loadDashboard();
        await loadStudents();

    } catch (error) {
        const message = $("admissionMessage") ? "admissionMessage" : "admissionMsg";
        showMessage(message, error.message, true);
    }
}

async function loadStudents() {
    try {
        const data = await api("/api/staff/students");
        const students = data.students || [];
        const tbody = $("studentRows");

        if (!tbody) return;

        tbody.innerHTML = "";

        if (!students.length) {
            tbody.innerHTML = '<tr><td colspan="6">No approved students are assigned to this staff account.</td></tr>';
            return;
        }

        students.forEach(s => {
            const tr = document.createElement("tr");

            const values = [
                s.name,
                s.fatherName,
                s.mobile,
                s.course,
                s.status,
                s.dob
            ];

            values.forEach(value => {
                const td = document.createElement("td");
                td.textContent = value || "-";
                tr.appendChild(td);
            });

            tbody.appendChild(tr);
        });

    } catch (error) {
        showMessage("message", error.message, true);
    }
}

function today() {
    const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(new Date());

    const values = Object.fromEntries(
        parts.map(part => [part.type, part.value])
    );

    return `${values.year}-${values.month}-${values.day}`;
}

async function loadAttendance() {
    try {
        const dateInput = $("attendanceDate");
        if (!dateInput) throw new Error("Attendance Date field not found.");

        dateInput.max = today();
        dateInput.disabled = false;
        if (!dateInput.value) dateInput.value = today();

        const date = dateInput.value;
        if (!date || date > today()) {
            throw new Error("Future dates are not allowed.");
        }

        const [studentData, attendanceData] = await Promise.all([
            api("/api/staff/students"),
            api("/api/staff/attendance?date=" + encodeURIComponent(date))
        ]);

        const students = (studentData.students || []).filter(s =>
            String(s.status || "approved").toLowerCase() === "approved"
        );

        const records = attendanceData.records || attendanceData.attendance || [];
        const closed = !!attendanceData.closed;
        const dayCloseBtn = $("dayCloseBtn");
        const dayCloseMessage = $("dayCloseMessage");

        if (dayCloseBtn) {
            dayCloseBtn.disabled = closed;
            dayCloseBtn.textContent = closed ? "Day Closed" : "Day Close";
        }

        if (dayCloseMessage) {
            dayCloseMessage.textContent = closed
                ? "Selected date is already closed: " + date
                : "Selected date: " + date;
        }

        const tbody = $("attendanceRows");
        if (!tbody) return;
        tbody.innerHTML = "";

        let present = 0;
        let absent = 0;

        students.forEach(s => {
            const record = records.find(r =>
                String(r.studentId) === String(s.id) &&
                String(r.date).slice(0, 10) === date
            );

            const status = record?.status || "pending";
            if (status === "present") present++;
            if (status === "absent") absent++;

            const tr = document.createElement("tr");
            const name = document.createElement("td");
            name.textContent = s.name || "-";
            tr.appendChild(name);

            const mobile = document.createElement("td");
            mobile.textContent = s.mobile || "-";
            tr.appendChild(mobile);

            const selectCell = document.createElement("td");
            const select = document.createElement("select");

            [
                { value: "pending", label: "Select Status" },
                { value: "present", label: "Present" },
                { value: "absent", label: "Absent" }
            ].forEach(item => {
                const option = document.createElement("option");
                option.value = item.value;
                option.textContent = item.label;
                select.appendChild(option);
            });

            select.value = status;
            select.disabled = !!record || closed;
            selectCell.appendChild(select);
            tr.appendChild(selectCell);

            const action = document.createElement("td");
            const button = document.createElement("button");
            button.type = "button";
            button.textContent = record ? "Saved" : "Save";
            button.disabled = !!record || closed || status === "pending";

            select.addEventListener("change", () => {
                button.disabled = !!record || closed || select.value === "pending";
            });

            button.onclick = async () => {
                try {
                    button.disabled = true;
                    await api("/api/staff/attendance", "POST", {
                        studentId: s.id,
                        status: select.value,
                        date
                    });
                    showMessage("message", "Attendance saved successfully.");
                    await loadAttendance();
                    await loadDashboard();
                } catch (error) {
                    showMessage("message", error.message, true);
                    button.disabled = false;
                }
            };

            action.appendChild(button);
            tr.appendChild(action);
            tbody.appendChild(tr);
        });

        if ($("presentCount")) $("presentCount").textContent = present;
        if ($("absentCount")) $("absentCount").textContent = absent;

        if (!students.length) {
            tbody.innerHTML = '<tr><td colspan="4">No approved students are assigned to this staff account.</td></tr>';
        }
    } catch (error) {
        showMessage("message", error.message, true);
    }
}

async function closeStaffDay() {
    const button = $("dayCloseBtn");
    const message = $("dayCloseMessage");
    const date = $("attendanceDate")?.value || today();

    if (!button) return;
    if (!confirm("Selected date " + date + " cha Day Close karaycha aahe ka?")) return;

    try {
        button.disabled = true;
        if (message) message.textContent = "Day Close processing...";

        const result = await api("/api/staff/day-close", "POST", { date });

        if (message) message.textContent = result.message || "Day closed successfully.";
        showMessage("message", result.message || "Day closed successfully.");

        await loadAttendance();
        await loadDashboard();
    } catch (error) {
        if (message) message.textContent = error.message;
        showMessage("message", error.message, true);
        button.disabled = false;
    }
}

async function logout() {
    try {
        await api("/api/logout", "POST", {});
    } catch (error) {
        console.error("Logout error:", error);
    }

    location.reload();
}

document.addEventListener("DOMContentLoaded", () => {
    $("loginForm")?.addEventListener("submit", login);
    $("admissionForm")?.addEventListener("submit", submitAdmission);
    loadCourses();

    $("attendanceDate")?.addEventListener("change", loadAttendance);

    if ($("attendanceDate")) {
        $("attendanceDate").value = today();
    }

    showPage("login");
});
