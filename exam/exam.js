"use strict";

let questions = [];
let answers = [];
let currentQuestion = 0;
let deadline = null;
let timerInterval = null;
let saving = false;
let submitting = false;
let uploadedFiles = {};
let instructionFiles = {};
let currentPhase = "loading";

const $ = id => document.getElementById(id);

const categories = {
    word: "Word Document",
    excel: "Excel Spreadsheet",
    pdf: "PDF Document",
    other: "Other Files"
};

async function api(url, options = {}) {
    const response = await fetch(url, {
        credentials: "same-origin",
        cache: "no-store",
        ...options
    });

    const data = await response.json().catch(() => ({}));

    if (response.status === 401) {
        location.href = "/student/";
        throw new Error("Please login again.");
    }

    if (!response.ok || !data.success) {
        throw new Error(data.message || "Request failed.");
    }

    return data;
}

function showMessage(message) {
    $("examMessage").textContent = message;
}

function showOnly(sectionId) {
    [
        "examIntro",
        "mcqWorkspace",
        "practicalWorkspace",
        "resultSection"
    ].forEach(id => {
        $(id).hidden = id !== sectionId;
    });
}

function formatTime(ms) {
    const seconds = Math.max(0, Math.ceil(ms / 1000));
    const minutes = Math.floor(seconds / 60);
    const remaining = seconds % 60;

    return String(minutes).padStart(2, "0") + ":" +
        String(remaining).padStart(2, "0");
}

function startTimer() {
    if (timerInterval) clearInterval(timerInterval);

    updateTimer();

    timerInterval = setInterval(updateTimer, 1000);
}

function updateTimer() {
    if (!deadline) return;

    const remaining = deadline - Date.now();

    if (currentPhase === "mcq") {
        $("mcqTimer").textContent = formatTime(remaining);
    }

    if (currentPhase === "practical") {
        $("practicalTimer").textContent = formatTime(remaining);
    }

    if (remaining <= 0) {
        clearInterval(timerInterval);
        timerInterval = null;
        refreshSession();
    }
}

async function refreshSession() {
    try {
        const data = await api("/api/exam/session");
        handleSession(data);
    } catch (error) {
        console.error(error);
        showMessage(error.message);
    }
}

async function loadSession() {
    try {
        const data = await api("/api/exam/session");
        handleSession(data);
    } catch (error) {
        showMessage(error.message || "Unable to load exam.");
        $("startExam").disabled = true;
    }
}

function renderIntroInstructionFiles(files) {
    const container = $("introInstructionFiles");
    container.innerHTML = "";

    const assigned = Object.keys(categories).filter(category =>
        files && files[category]
    );

    const heading = document.createElement("h3");
    heading.textContent = "Admin Practical Instruction Files";
    container.appendChild(heading);

    if (!assigned.length) {
        const message = document.createElement("p");
        message.textContent = "Admin has not uploaded any practical instruction files yet.";
        container.appendChild(message);
        return;
    }

    assigned.forEach(category => {
        const file = files[category];

        const card = document.createElement("div");
        card.className = "file-card";

        const title = document.createElement("h3");
        title.textContent = categories[category];

        const name = document.createElement("p");
        name.textContent = "Admin File: " + (file.name || "Instruction file");

        const link = document.createElement("a");
        link.href = file.downloadUrl;
        link.textContent = "Download " + categories[category];
        link.target = "_blank";
        link.rel = "noopener";

        card.appendChild(title);
        card.appendChild(name);
        card.appendChild(link);
        container.appendChild(card);
    });
}
function handleSession(data) {
    currentPhase = data.phase || "not_started";

    if (data.course) {
        $("courseName").textContent = "Course: " + data.course;
        $("examCourseHeading").textContent = data.course + " - MCQ";
        $("practicalCourse").textContent = "Course: " + data.course;
    }

    if (currentPhase === "not_started") {
        showOnly("examIntro");
        $("totalQuestions").textContent = data.totalQuestions || "--";
        renderIntroInstructionFiles(data.instructionFiles || {});
        $("startExam").disabled = false;
        showMessage("Your examination is ready. Click Start Examination.");
        return;
    }

    if (currentPhase === "mcq") {
        questions = Array.isArray(data.questions) ? data.questions : [];
        answers = Array.isArray(data.answers)
            ? data.answers.slice()
            : new Array(questions.length).fill(null);

        while (answers.length < questions.length) answers.push(null);

        deadline = Number(data.deadline);
        $("totalQuestions").textContent = questions.length;

        showOnly("mcqWorkspace");
        createPalette();
        showQuestion();
        updateAnsweredCount();
        startTimer();
        return;
    }

    if (currentPhase === "practical") {
        deadline = Number(data.deadline);
        uploadedFiles = data.uploadedFiles || {};
        instructionFiles = data.instructionFiles || {};

        $("mcqMarksDisplay").textContent =
            (data.mcqMarks ?? "--") + " / 40";

        showOnly("practicalWorkspace");
        renderPracticalFiles();
        startTimer();
        return;
    }

    if (currentPhase === "completed") {
        clearInterval(timerInterval);
        showOnly("resultSection");
        $("resultTitle").textContent = "Examination Completed";
        $("resultMessage").textContent =
            "Your exam and practical files have been locked successfully.";
        $("resultStatus").textContent = "PENDING ADMIN REVIEW";
        return;
    }

    if (currentPhase === "expired") {
        clearInterval(timerInterval);
        showOnly("resultSection");
        $("resultTitle").textContent = "Examination Time Expired";
        $("resultMessage").textContent =
            "Your examination time has expired. Please contact Admin.";
        $("resultStatus").textContent = "CONTACT ADMIN";
        return;
    }

    showOnly("examIntro");
    showMessage(data.message || "Examination status unavailable.");
}

async function startExam() {
    $("startExam").disabled = true;

    try {
        const data = await api("/api/exam/start", {
            method: "POST"
        });

        handleSession(data);
    } catch (error) {
        showMessage(error.message);
        $("startExam").disabled = false;
    }
}

function createPalette() {
    const palette = $("questionPalette");
    palette.innerHTML = "";

    questions.forEach((question, index) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "palette-btn";
        button.textContent = index + 1;

        button.addEventListener("click", () => {
            currentQuestion = index;
            showQuestion();
        });

        palette.appendChild(button);
    });
}

function updatePalette() {
    document.querySelectorAll(".palette-btn").forEach((button, index) => {
        button.classList.toggle("answered", answers[index] !== null);
        button.classList.toggle("current", index === currentQuestion);
    });
}

function updateAnsweredCount() {
    const count = answers.filter(value =>
        value !== null && value !== undefined
    ).length;

    $("answeredCount").textContent =
        count + " / " + questions.length + " answered";
}

function showQuestion() {
    if (!questions.length) return;

    const question = questions[currentQuestion];

    $("questionCounter").textContent =
        "Question " + (currentQuestion + 1) +
        " of " + questions.length;

    $("questionNumber").textContent =
        "QUESTION " + String(currentQuestion + 1).padStart(2, "0");

    $("questionText").textContent = question.question || "";

    $("examProgressBar").style.width =
        ((currentQuestion + 1) / questions.length * 100) + "%";

    const container = $("optionsContainer");
    container.innerHTML = "";

    (question.options || []).forEach((option, index) => {
        const label = document.createElement("label");
        label.className = "option";

        const radio = document.createElement("input");
        radio.type = "radio";
        radio.name = "answer";
        radio.value = index;
        radio.checked = Number(answers[currentQuestion]) === index;

        if (radio.checked) label.classList.add("selected");

        const text = document.createElement("span");
        text.textContent =
            String.fromCharCode(65 + index) + ". " + option;

        radio.addEventListener("change", () => {
            saveAnswer(index);
        });

        label.appendChild(radio);
        label.appendChild(text);
        container.appendChild(label);
    });

    $("previousBtn").disabled = currentQuestion === 0;
    $("nextBtn").hidden = currentQuestion === questions.length - 1;

    updatePalette();
}

async function saveAnswer(index) {
    if (saving || currentPhase !== "mcq") return;

    answers[currentQuestion] = index;
    saving = true;

    $("saveStatus").textContent = "Saving answer...";

    try {
        await api("/api/exam/mcq/answers", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ answers })
        });

        $("saveStatus").textContent = "All answers saved.";
    } catch (error) {
        $("saveStatus").textContent = "Save failed: " + error.message;
    } finally {
        saving = false;
        updateAnsweredCount();
        showQuestion();
    }
}

function nextQuestion() {
    if (currentQuestion < questions.length - 1) {
        currentQuestion++;
        showQuestion();
    }
}

function previousQuestion() {
    if (currentQuestion > 0) {
        currentQuestion--;
        showQuestion();
    }
}

async function submitMCQ() {
    if (submitting || saving) return;

    const unanswered = answers.filter(value =>
        value === null || value === undefined
    ).length;

    if (unanswered > 0) {
        alert("Please answer all MCQ questions. Unanswered: " + unanswered);
        const firstMissing = answers.findIndex(value =>
            value === null || value === undefined
        );

        if (firstMissing >= 0) {
            currentQuestion = firstMissing;
            showQuestion();
        }
        return;
    }

    if (!confirm("Submit MCQ and start the 40-minute Practical examination?")) {
        return;
    }

    submitting = true;
    $("submitMCQBtn").disabled = true;

    try {
        const data = await api("/api/exam/mcq/submit", {
            method: "POST"
        });

        handleSession({
            ...data,
            phase: data.phase,
            course: $("courseName").textContent.replace("Course: ", ""),
            uploadedFiles: {},
            instructionFiles: {}
        });

        await refreshSession();
    } catch (error) {
        alert(error.message);
        $("submitMCQBtn").disabled = false;
    } finally {
        submitting = false;
    }
}

function renderPracticalFiles() {
    const container = $("practicalFiles");
    container.innerHTML = "";

    const assigned = Object.keys(categories).filter(category =>
        instructionFiles[category]
    );

    if (!assigned.length) {
        $("practicalMessage").textContent =
            "No practical instruction files have been assigned by Admin.";
    } else {
        $("practicalMessage").textContent =
            "Upload one completed file for every assigned category.";
    }

    assigned.forEach(category => {
        const instruction = instructionFiles[category];
        const uploaded = uploadedFiles[category];

        const card = document.createElement("div");
        card.className = "file-card";

        const heading = document.createElement("h3");
        heading.textContent = categories[category];

        const adminName = document.createElement("p");
        adminName.textContent =
            "Admin File: " + (instruction.name || "Instruction file");

        const download = document.createElement("a");
        download.href = instruction.downloadUrl;
        download.textContent = "Download Admin Instruction";
        download.target = "_blank";
        download.rel = "noopener";

        const input = document.createElement("input");
        input.type = "file";
        input.id = "upload-" + category;
        input.accept = category === "word" ? ".doc,.docx" :
            category === "excel" ? ".xls,.xlsx" :
            category === "pdf" ? ".pdf" :
            ".jpg,.jpeg,.png,.ppt,.pptx,.zip,.txt,.csv";

        const status = document.createElement("p");
        status.className = "file-status";
        status.id = "status-" + category;
        status.textContent = uploaded && uploaded.originalName
            ? "Uploaded: " + uploaded.originalName
            : "Not uploaded yet";

        const uploadButton = document.createElement("button");
        uploadButton.type = "button";
        uploadButton.className = "start-btn";
        uploadButton.textContent = uploaded ? "Replace File" : "Upload File";

        uploadButton.addEventListener("click", () =>
            uploadPracticalFile(category)
        );

        card.appendChild(heading);
        card.appendChild(adminName);
        card.appendChild(download);
        card.appendChild(input);
        card.appendChild(status);
        card.appendChild(uploadButton);

        container.appendChild(card);
    });

    updateUploadProgress();
}

async function uploadPracticalFile(category) {
    const input = $("upload-" + category);
    const file = input && input.files[0];

    if (!file) {
        alert("Please select a file first.");
        return;
    }

    const button = input.parentElement.querySelector("button");
    button.disabled = true;
    button.textContent = "Uploading...";

    const formData = new FormData();
    formData.append("file", file);

    try {
        const data = await api(
            "/api/exam/practical/upload/" + category,
            {
                method: "POST",
                body: formData
            }
        );

        uploadedFiles[category] = {
            originalName: data.fileName
        };

        $("status-" + category).textContent =
            "Uploaded: " + data.fileName;

        input.value = "";
        updateUploadProgress();
    } catch (error) {
        alert(error.message);
    } finally {
        button.disabled = false;
        button.textContent = "Replace File";
    }
}

function updateUploadProgress() {
    const assigned = Object.keys(instructionFiles).filter(category =>
        instructionFiles[category]
    );

    const completed = assigned.filter(category =>
        uploadedFiles[category] &&
        (uploadedFiles[category].originalName ||
         uploadedFiles[category].storedName)
    );

    $("uploadProgress").textContent =
        completed.length + " / " + assigned.length + " files uploaded";

    $("completeExamBtn").disabled =
        completed.length !== assigned.length;
}

async function completeExam() {
    if (!confirm(
        "Complete your examination? After completion, your files will be locked and cannot be changed."
    )) return;

    $("completeExamBtn").disabled = true;

    try {
        const data = await api("/api/exam/complete", {
            method: "POST"
        });

        clearInterval(timerInterval);
        currentPhase = "completed";

        showOnly("resultSection");

        $("resultTitle").textContent = "Examination Submitted";
        $("resultMessage").textContent = data.message ||
            "Your exam is submitted successfully.";

        $("obtainedMarks").textContent =
            (data.result && data.result.mcqMarks != null
                ? data.result.mcqMarks
                : "--") + " / 40";

        $("resultStatus").textContent = "PENDING ADMIN REVIEW";
    } catch (error) {
        alert(error.message);
        $("completeExamBtn").disabled = false;
    }
}

$("startExam").addEventListener("click", startExam);
$("nextBtn").addEventListener("click", nextQuestion);
$("previousBtn").addEventListener("click", previousQuestion);
$("submitMCQBtn").addEventListener("click", submitMCQ);
$("completeExamBtn").addEventListener("click", completeExam);

loadSession();