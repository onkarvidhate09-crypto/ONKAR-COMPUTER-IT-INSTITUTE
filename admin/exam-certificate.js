(function(){
"use strict";
const main=document.querySelector("main.container");
if(!main)return;
const style=document.createElement("style");
style.textContent=`.ec-panel{background:#fff;padding:20px;margin:22px 0;border-radius:12px;box-shadow:0 2px 10px #0001}.ec-panel h2{margin-top:0}.ec-row{display:flex;gap:10px;flex-wrap:wrap;margin:10px 0}.ec-panel input,.ec-panel select,.ec-panel textarea{padding:10px;border:1px solid #ccc;border-radius:6px;max-width:100%}.ec-panel button{padding:9px 14px;border:0;border-radius:6px;background:#1d4ed8;color:white;cursor:pointer;margin:3px}.ec-panel button:disabled{opacity:.5}.ec-table{width:100%;border-collapse:collapse;margin-top:12px}.ec-table th,.ec-table td{padding:9px;border:1px solid #ddd;text-align:left}.ec-table th{background:#eef2ff}.ec-message{margin:8px 0;color:#075985}.ec-question{border:1px solid #ddd;padding:12px;margin:10px 0;border-radius:8px}.ec-question input{margin:4px}.ec-preview{background:#fff;border:3px double #92400e;padding:25px;margin-top:15px;text-align:center}.ec-preview img{max-width:130px}.ec-small{font-size:13px;color:#555}@media(max-width:650px){.ec-table{display:block;overflow-x:auto}}`;
document.head.appendChild(style);

const isExamPage = /exam-panel\.html/i.test(location.pathname);
document.body.classList.add(isExamPage ? "ec-exam-page" : "ec-dashboard-page");

const pageModeStyle = document.createElement("style");
pageModeStyle.textContent = `
body.ec-dashboard-page #ecExamSetup,
body.ec-dashboard-page #ecPermission,
body.ec-dashboard-page #ecPractical,
body.ec-dashboard-page #ecCourseManagement {
    display: none !important;
}
body.ec-exam-page #ecCertificates {
    display: none !important;
}
body.ec-exam-page .ec-panel {
    margin: 18px 0;
}
`;
document.head.appendChild(pageModeStyle);

const certificatePrintStyle=document.createElement("style");
certificatePrintStyle.textContent=`
@page {
    size: A4 landscape;
    margin: 8mm;
}
@media print {
    body * {
        visibility: hidden !important;
    }
    #ecPrintCertificate,
    #ecPrintCertificate * {
        visibility: visible !important;
    }
    #ecPrintCertificate {
        position: absolute !important;
        left: 0 !important;
        top: 0 !important;
        width: 281mm !important;
        height: 194mm !important;
        box-sizing: border-box !important;
        margin: 0 !important;
        padding: 10mm !important;
        overflow: hidden !important;
        background: white !important;
        border: 5px double #92400e !important;
        text-align: center !important;
        page-break-inside: avoid !important;
    }
    #ecPrintCertificate img {
        max-width: 35mm !important;
        max-height: 35mm !important;
        object-fit: contain !important;
    }
    #ecPrintCertificate img[alt="Certificate QR Code"] {
        max-width: 28mm !important;
        max-height: 28mm !important;
    }
    button {
        display: none !important;
    }
}
`;
document.head.appendChild(certificatePrintStyle);
const section=document.createElement("section");
section.innerHTML=`
<div class="ec-panel" id="ecExamSetup"><h2>📝 Course Exam Setup</h2>
<p>प्रत्येक Course साठी 1 ते 40 MCQ प्रश्न तयार करा. प्रत्येक प्रश्नाला 4 पर्याय आणि योग्य उत्तर निवडा.</p>
<div class="ec-row"><select id="ecCourse"><option value="">Select Course</option></select><button id="ecAddQuestion">+ Add MCQ</button><button id="ecSaveExam">Save Course Exam</button></div>
<div id="ecQuestions"></div><p id="ecExamMsg" class="ec-message"></p><h3>Saved Course Exams</h3><div id="ecCourseList">Loading...</div></div>
<div class="ec-panel" id="ecPermission"><h2>🔐 Student Exam Permission</h2><p>30 दिवस पूर्ण केलेल्या Approved विद्यार्थ्यांना Exam सुरू करण्याची परवानगी द्या.</p><button id="ecLoadStudents">Refresh Students</button><div id="ecStudentList">Loading...</div><p id="ecPermissionMsg" class="ec-message"></p></div>
<div class="ec-panel" id="ecPractical"><h2>✍️ Practical Answer Checking</h2><p>विद्यार्थ्यांचे Practical उत्तर तपासा आणि 60 पैकी गुण द्या. MCQ चे गुण आपोआप जोडले जातील.</p><button id="ecLoadPending">Refresh Pending Exams</button><div id="ecPendingList">Loading...</div><p id="ecPracticalMsg" class="ec-message"></p></div>
<div class="ec-panel" id="ecCertificates"><h2>🎓 Certificate Management</h2><p>PASS विद्यार्थ्यांचे Certificate, QR Code आणि Print पाहा.</p><div class="ec-row"><input id="ecCertificateNumber" placeholder="Enter Certificate Number (GO00001)"><button id="ecFindCertificate">Search & Generate Certificate</button></div><p id="ecLookupMsg" class="ec-message"></p><button id="ecLoadCertificates">Refresh Students & Certificates</button>
<button type="button" id="ecDemoCertificate">Preview Demo Certificate</button>
<h3>Exam Completed Students (PASS)</h3>
<div id="ecExamPassedList">Loading...</div>
<h3>Old / Issued Certificates</h3>
<div id="ecCertificateList">Loading...</div><div id="ecCertificatePreview"></div></div>`;
main.appendChild(section);

const certificatePanel = section.querySelector("#ecCertificates");
const certificateMount = document.getElementById("ecCertificateMount");
if (certificatePanel && certificateMount) {
    certificateMount.appendChild(certificatePanel);
}
section.insertAdjacentHTML("afterbegin", `
<div class="ec-panel" id="ecCourseManagement">
<h2>📚 Course Management</h2>
<div class="ec-row">
<input id="ecNewCourseName" placeholder="New Course Name">
<button type="button" id="ecAddNewCourse">+ Add New Course</button>
</div>
<p id="ecNewCourseMsg" class="ec-message"></p>
<hr>
<h3>Course-wise Exam Permission</h3>
<div class="ec-row">
<select id="ecCourseAdminSelect"><option value="">Loading Courses...</option></select>
<button type="button" id="ecBulkEnable">Enable Exam for Eligible Students</button>
</div>
<p id="ecBulkEnableMsg" class="ec-message"></p>
<div id="ecBulkSummary"></div>
</div>`);
const $=id=>document.getElementById(id);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
async function api(url,options={}){const r=await fetch(url,{credentials:"same-origin",headers:{"Content-Type":"application/json",...(options.headers||{})},...options});const d=await r.json();if(!r.ok||d.success===false)throw Error(d.message||"Request failed");return d;}
function dataOf(d,key){return d[key]||d.data?.[key]||[];}
async function loadAdminCourses(){
    const select=$("ecCourseAdminSelect");
    const examSelect=$("ecCourse");
    try{
        const d=await api("/api/courses");
        const courses=dataOf(d,"courses");
        const old=select.value;
        const oldExam=examSelect.value;

        select.innerHTML='<option value="">Select Course</option>';
        examSelect.innerHTML='<option value="">Select Course</option>';

        courses.forEach(x=>{
            const name=typeof x==="string"?x:x.name;
            if(!name)return;

            [select,examSelect].forEach(target=>{
                const op=document.createElement("option");
                op.value=name;
                op.textContent=name;
                target.appendChild(op);
            });
        });

        if(old)select.value=old;
        if(oldExam)examSelect.value=oldExam;
        if(examSelect.value)select.value=examSelect.value;
    }catch(e){
        $("ecNewCourseMsg").textContent=e.message;
    }
}
$("ecAddNewCourse").onclick=async()=>{
    const name=$("ecNewCourseName").value.trim();
    if(!name){
        $("ecNewCourseMsg").textContent="Course Name लिहा.";
        return;
    }
    const b=$("ecAddNewCourse");
    b.disabled=true;
    try{
        const d=await api("/api/admin/courses",{
            method:"POST",
            body:JSON.stringify({name})
        });
        $("ecNewCourseMsg").textContent=d.message||"Course Added.";
        $("ecNewCourseName").value="";
        await loadAdminCourses();
        $("ecCourseAdminSelect").value=name;
        $("ecCourse").value=name;
    }catch(e){
        $("ecNewCourseMsg").textContent=e.message;
    }finally{
        b.disabled=false;
    }
};

$("ecCourse").addEventListener("change",()=>{
    $("ecCourseAdminSelect").value=$("ecCourse").value;
});
$("ecCourseAdminSelect").addEventListener("change",()=>{
    $("ecCourse").value=$("ecCourseAdminSelect").value;
});

$("ecBulkEnable").onclick=async()=>{
    const course=$("ecCourseAdminSelect").value;
    if(!course){
        $("ecBulkEnableMsg").textContent="आधी Course निवडा.";
        return;
    }
    if(!confirm(course+" या Course मधील पात्र विद्यार्थ्यांना Exam Permission द्यायची?"))return;
    const b=$("ecBulkEnable");
    b.disabled=true;
    $("ecBulkEnableMsg").textContent="Processing...";
    try{
        const d=await api("/api/admin/course-exam-enable",{
            method:"POST",
            body:JSON.stringify({course})
        });
        const x=d.data||d;
        $("ecBulkEnableMsg").textContent=d.message||"Permission Updated.";
        $("ecBulkSummary").innerHTML=
            "<p><b>Course:</b> "+esc(x.course)+
            "<br><b>Total Students:</b> "+esc(x.totalStudents)+
            "<br><b>Eligible Students:</b> "+esc(x.eligibleStudents)+
            "<br><b>Newly Enabled:</b> "+esc(x.newlyEnabled)+
            "<br><b>Already Enabled:</b> "+esc(x.alreadyEnabled)+
            "<br><b>Not Eligible:</b> "+esc(x.notEligible)+"</p>";
        loadStudents();
    }catch(e){
        $("ecBulkEnableMsg").textContent=e.message;
    }finally{
        b.disabled=false;
    }
};
let questions=[];
function addQuestion(){
if(questions.length>=20){$("ecExamMsg").textContent="कमाल 20 प्रश्नच जोडता येतील.";return;}
const n=questions.length+1;questions.push({question:"",options:["","","",""],answer:0});
const box=document.createElement("div");box.className="ec-question";box.dataset.index=n-1;
box.innerHTML=`<b>प्रश्न ${n}</b> <button type="button" class="ec-remove">Remove</button><br><input class="ec-qtext" style="width:95%" placeholder="प्रश्न लिहा"><div>${[0,1,2,3].map(i=>`<div><input class="ec-option" data-option="${i}" placeholder="Option ${i+1}"><label><input type="radio" name="ec-correct-${n}" value="${i}" ${i===0?"checked":""}> योग्य उत्तर</label></div>`).join("")}</div>`;
$("ecQuestions").appendChild(box);
box.querySelector(".ec-remove").onclick=()=>{questions.splice(Number(box.dataset.index),1);renderQuestions();};
}
function renderQuestions(){const old=questions.slice();$("ecQuestions").innerHTML="";questions=[];old.forEach(q=>{addQuestion();const b=$("ecQuestions").lastElementChild;b.querySelector(".ec-qtext").value=q.question;b.querySelectorAll(".ec-option").forEach((x,i)=>x.value=q.options[i]);b.querySelectorAll('input[type="radio"]').forEach(x=>x.checked=Number(x.value)===q.answer);});}
$("ecAddQuestion").onclick=addQuestion;
$("ecQuestions").addEventListener("input",e=>{const b=e.target.closest(".ec-question");if(!b)return;const i=Number(b.dataset.index);if(e.target.classList.contains("ec-qtext"))questions[i].question=e.target.value;if(e.target.classList.contains("ec-option"))questions[i].options[Number(e.target.dataset.option)]=e.target.value;});
$("ecQuestions").addEventListener("change",e=>{if(e.target.type==="radio"){const b=e.target.closest(".ec-question");questions[Number(b.dataset.index)].answer=Number(e.target.value);}});
$("ecSaveExam").onclick=async()=>{try{const course=$("ecCourse").value.trim();if(!course)throw Error("Course Name लिहा.");if(!questions.length)throw Error("किमान एक MCQ जोडा.");for(let i=0;i<questions.length;i++){const q=questions[i];if(!q.question.trim()||q.options.some(x=>!x.trim()))throw Error("प्रश्न "+(i+1)+" आणि चारही पर्याय पूर्ण भरा.");}const d=await api("/api/admin/course-exams",{method:"POST",body:JSON.stringify({course,questions})});$("ecExamMsg").textContent=d.message||"Exam Saved";loadCourseExams();}catch(e){$("ecExamMsg").textContent=e.message;}};
async function loadCourseExams(){
    try {
        const d = await api("/api/admin/course-exams");
        const a = dataOf(d, "courseExams");

        const categories = [
            { key: "word", label: "Word", accept: ".doc,.docx" },
            { key: "excel", label: "Excel", accept: ".xls,.xlsx" },
            { key: "pdf", label: "PDF", accept: ".pdf" },
            { key: "other", label: "Other", accept: ".jpg,.jpeg,.png,.ppt,.pptx,.zip,.txt,.csv" }
        ];

        $("ecCourseList").innerHTML = a.length ? `
            <table class="ec-table">
                <tr>
                    <th>Course</th>
                    <th>Questions</th>
                    <th>Practical Instruction Files</th>
                </tr>
                ${a.map(x => `
                    <tr>
                        <td>${esc(x.course)}</td>
                        <td>${(x.questions || []).length}</td>
                        <td>
                            <div style="display:grid;gap:12px;min-width:260px">
                                ${categories.map(c => {
                                    const file = x.practicalFiles && x.practicalFiles[c.key];
                                    return `
                                        <div style="border:1px solid #ddd;padding:10px;border-radius:8px">
                                            <b>${c.label}</b>
                                            <div style="margin:5px 0">
                                                ${file
                                                    ? `<a href="/api/admin/course-exams/${encodeURIComponent(x.id)}/practical-files/${c.key}" target="_blank">${esc(file.originalName)}</a>`
                                                    : "Not Uploaded"}
                                            </div>
                                            <input
                                                type="file"
                                                accept="${c.accept}"
                                                data-file-course="${esc(x.id)}"
                                                data-file-category="${c.key}"
                                            >
                                            <button
                                                type="button"
                                                data-upload-course="${esc(x.id)}"
                                                data-upload-category="${c.key}"
                                            >
                                                ${file ? "Replace " : "Upload "}${c.label}
                                            </button>
                                        </div>
                                    `;
                                }).join("")}
                            </div>
                        </td>
                    </tr>
                `).join("")}
            </table>
        ` : "No Course Exam Found.";

    } catch(e) {
        $("ecCourseList").textContent = e.message;
    }
}

$("ecCourseList").addEventListener("click", async e => {
    const button = e.target.closest("[data-upload-course]");
    if (!button) return;

    const id = button.dataset.uploadCourse;
    const category = button.dataset.uploadCategory;

    const fileInput = Array.from(
        $("ecCourseList").querySelectorAll("[data-file-course]")
    ).find(input =>
        input.dataset.fileCourse === id &&
        input.dataset.fileCategory === category
    );

    if (!fileInput || !fileInput.files.length) {
        alert("Please select a " + category + " file.");
        return;
    }

    const formData = new FormData();
    formData.append("file", fileInput.files[0]);

    button.disabled = true;
    button.textContent = "Uploading...";

    try {
        const response = await fetch(
            "/api/admin/course-exams/" +
            encodeURIComponent(id) +
            "/practical-files/" +
            encodeURIComponent(category),
            {
                method: "POST",
                credentials: "same-origin",
                body: formData
            }
        );

        const result = await response.json();

        if (!response.ok || result.success === false) {
            throw new Error(result.message || "Upload failed.");
        }

        alert(result.message || "Practical file uploaded successfully.");
        await loadCourseExams();

    } catch(err) {
        alert(err.message);
        button.disabled = false;
        button.textContent = "Upload " + category;
    }
});
async function loadStudents(){try{const d=await api("/api/admin/students");const a=dataOf(d,"students").filter(s=>s.status==="approved"&&s.examEligible);$("ecStudentList").innerHTML=a.length?`<table class="ec-table"><tr><th>Student</th><th>ID</th><th>Course</th><th>Permission</th></tr>${a.map(s=>`<tr><td>${esc(s.name)}</td><td>${esc(s.id)}</td><td>${esc(s.course)}</td><td>${s.examEnabled?'<b>Enabled</b>':`<button data-enable="${esc(s.id)}">Enable Exam</button>`}</td></tr>`).join("")}</table>`:"30 दिवस पूर्ण केलेले Approved विद्यार्थी सापडले नाहीत.";}catch(e){$("ecStudentList").textContent=e.message;}}
$("ecLoadStudents").onclick=loadStudents;
$("ecStudentList").addEventListener("click",async e=>{const b=e.target.closest("[data-enable]");if(!b)return;if(!confirm("या विद्यार्थ्याला Exam सुरू करण्याची परवानगी द्यायची?"))return;b.disabled=true;try{const d=await api("/api/admin/students/"+encodeURIComponent(b.dataset.enable)+"/exam-enable",{method:"POST",body:"{}"});$("ecPermissionMsg").textContent=d.message||"Exam Enabled";loadStudents();}catch(err){b.disabled=false;$("ecPermissionMsg").textContent=err.message;}});
async function loadPending() {
    try {
        const d = await api("/api/admin/course-exam-results");
        const results = dataOf(d, "results");

        const categories = [
            ["word", "Word"],
            ["excel", "Excel"],
            ["pdf", "PDF"],
            ["other", "Other"]
        ];

        $("ecPendingList").innerHTML = results.length ? `
        <table class="ec-table">
            <tr>
                <th>Student</th>
                <th>Course</th>
                <th>Student Practical Files</th>
                <th>MCQ / 40</th>
                <th>Practical / 60</th>
                <th>Total / 100</th>
                <th>Status</th>
                <th>Action</th>
            </tr>
            ${results.map(r => {
                const files = r.studentFiles || {};

                const fileLinks = categories.map(([key, label]) => {
                    const file = files[key];

                    return file && file.storedName
                        ? `<div><a href="/api/admin/course-exam-results/${encodeURIComponent(r.id)}/files/${key}" target="_blank" rel="noopener">Download ${label}: ${esc(file.originalName || "File")}</a></div>`
                        : `<div>${label}: Not uploaded</div>`;
                }).join("");

                const mcq = r.mcqMarks === undefined ? "—" : r.mcqMarks;
                const practical = r.practicalMarks === undefined ? "" : r.practicalMarks;
                const total = r.totalMarks === undefined ? "—" : r.totalMarks;

                const statusText = r.status === "marks_draft"
                    ? "Marks Saved - Awaiting Final Submit"
                    : r.status === "reviewed"
                        ? "Final Submitted"
                        : "Pending Review";

                const actions = r.status === "reviewed"
                    ? "Final Submitted"
                    : `<button data-save-marks="${esc(r.id)}">Save Practical Marks</button>
                       ${r.status === "marks_draft"
                            ? `<button data-final-submit="${esc(r.id)}">Final Submit</button>`
                            : ""}`;

                return `
                <tr>
                    <td>${esc(r.studentName)}<br>${esc(r.studentId)}</td>
                    <td>${esc(r.course)}</td>
                    <td style="min-width:210px">${fileLinks}</td>
                    <td>${esc(mcq)} / 40</td>
                    <td>
                        <input type="number" min="0" max="60"
                            id="ec-practical-${esc(r.id)}"
                            value="${esc(practical)}" style="width:75px"
                            ${r.status === "reviewed" ? "disabled" : ""}>
                    </td>
                    <td>${esc(total)}</td>
                    <td>${statusText}</td>
                    <td>${actions}</td>
                </tr>`;
            }).join("")}
        </table>` : "Practical Exam submissions unavailable.";

    } catch (e) {
        $("ecPendingList").textContent = e.message;
    }
}

$("ecLoadPending").onclick = loadPending;

$("ecPendingList").addEventListener("click", async e => {
    const saveButton = e.target.closest("[data-save-marks]");
    const finalButton = e.target.closest("[data-final-submit]");

    if (!saveButton && !finalButton) return;

    const button = saveButton || finalButton;
    const id = saveButton
        ? saveButton.dataset.saveMarks
        : finalButton.dataset.finalSubmit;

    button.disabled = true;

    try {
        if (saveButton) {
            const practicalInput = $("ec-practical-" + id);

            if (!practicalInput || practicalInput.value.trim() === "") {
                throw new Error("Practical marks 0 to 60 enter kara.");
            }

            const practicalMarks = Number(practicalInput.value);

            if (!Number.isInteger(practicalMarks) ||
                practicalMarks < 0 || practicalMarks > 60) {
                throw new Error("Practical marks must be a whole number from 0 to 60.");
            }

            if (!confirm("Practical " + practicalMarks +
                "/60 marks Draft mhanun save karayche?")) {
                button.disabled = false;
                return;
            }

            const d = await api(
                "/api/admin/course-exam-results/" + encodeURIComponent(id),
                {
                    method: "PUT",
                    body: JSON.stringify({ practicalMarks })
                }
            );

            $("ecPracticalMsg").textContent =
                d.message || "Practical marks saved as draft.";

        } else {
            if (!confirm("Final Submit karaycha? Submit zalyanantar result reviewed hoil.")) {
                button.disabled = false;
                return;
            }

            const d = await api(
                "/api/admin/course-exam-results/" +
                    encodeURIComponent(id) + "/final-submit",
                {
                    method: "POST",
                    body: "{}"
                }
            );

            $("ecPracticalMsg").textContent =
                d.message || "Final exam submitted successfully.";
        }

        await loadPending();
        await loadCertificates();

    } catch (err) {
        button.disabled = false;
        $("ecPracticalMsg").textContent = err.message;
    }
});
async function loadCertificates(){
try{
const responses=await Promise.all([
api("/api/admin/certificate-candidates"),
api("/api/admin/certificates")
]);

const passed=dataOf(responses[0],"students");
const certificates=dataOf(responses[1],"certificates");

$("ecExamPassedList").innerHTML=passed.length?
`<table class="ec-table">
<tr><th>Student Name</th><th>Student ID</th><th>Course</th><th>Certificate</th></tr>
${passed.map(s=>`<tr>
<td>${esc(s.name)}</td>
<td>${esc(s.id)}</td>
<td>${esc(s.courseName)}</td>
<td>${s.certificateNumber?
`<button data-certificate="${esc(s.certificateNumber)}">View Certificate</button>`:
`<button data-issue="${esc(s.id)}">Issue Certificate</button>`}</td>
</tr>`).join("")}
</table>`:"अजून Exam PASS झालेले विद्यार्थी नाहीत.";

$("ecCertificateList").innerHTML=certificates.length?
`<table class="ec-table">
<tr><th>Certificate No.</th><th>Student</th><th>Student ID</th><th>Course</th><th>Percentage</th><th>Status</th><th>Action</th></tr>
${certificates.map(c=>`<tr>
<td>${esc(c.certificateNumber)}</td>
<td>${esc(c.studentName)}</td>
<td>${esc(c.studentId)}</td>
<td>${esc(c.courseName)}</td>
<td>${esc(c.percentage)}%</td>
<td>${esc(c.status)}</td>
<td><button data-certificate="${esc(c.certificateNumber)}">View / QR</button></td>
</tr>`).join("")}
</table>`:"जुने Certificate उपलब्ध नाहीत.";

}catch(e){
$("ecExamPassedList").textContent=e.message;
$("ecCertificateList").textContent=e.message;
}
}$("ecLoadCertificates").onclick=loadCertificates;
$("ecExamPassedList").addEventListener("click", async e => {
    const b = e.target.closest("[data-issue]");
    if (!b) return;

    if (!confirm("या विद्यार्थ्याचे Certificate जारी करायचे आहे का?")) return;

    b.disabled = true;

    try {
        const d = await api(
            "/api/admin/certificates/" + encodeURIComponent(b.dataset.issue) + "/issue",
            { method: "POST", body: "{}" }
        );

        $("ecLookupMsg").textContent = d.message || "Certificate issued successfully.";
        await loadCertificates();
    } catch (err) {
        $("ecLookupMsg").textContent = err.message;
        b.disabled = false;
    }
});

function renderProfessionalCertificate(c, demo = false) {
    const photo = c.studentPhoto
        ? `<img class="ec-pro-photo" src="${esc(c.studentPhoto)}" alt="Student Photo">`
        : `<div class="ec-pro-photo ec-pro-no-photo">STUDENT<br>PHOTO</div>`;

    const qr = c.qrCode
        ? `<img class="ec-pro-qr" src="${esc(c.qrCode)}" alt="Certificate QR Code">`
        : `<div class="ec-pro-qr ec-pro-demo-qr"><span>SAMPLE<br>QR</span></div>`;

    const date = c.completionDate
        ? new Date(c.completionDate).toLocaleDateString("en-IN")
        : "-";

    $("ecCertificatePreview").innerHTML = `
    <div class="ec-pro-certificate" id="ecPrintCertificate">
      <div class="ec-pro-inner">
        <div class="ec-pro-topline">ONKAR COMPUTER IT INSTITUTE</div>
        <div class="ec-pro-brand">
          <div class="ec-pro-logo">ON</div>
          <div>
            <div class="ec-pro-institute">ONKAR COMPUTER IT INSTITUTE</div>
            <div class="ec-pro-location">KHOKAR FATA • MAHARASHTRA</div>
          </div>
        </div>
        <div class="ec-pro-divider"><span>✦</span></div>
        <div class="ec-pro-kicker">PROUDLY PRESENTS</div>
        <div class="ec-pro-heading">CERTIFICATE</div>
        <div class="ec-pro-subheading">OF COURSE COMPLETION</div>
        <p class="ec-pro-intro">This certificate is proudly presented to</p>
        <div class="ec-pro-student">${esc(c.studentName || "Student Name")}</div>
        <div class="ec-pro-underline"></div>
        <p class="ec-pro-description">
          In recognition of successfully completing the
          <strong>${esc(c.courseName || "Computer Course")}</strong>
          and demonstrating dedication, practical knowledge and commitment to learning.
        </p>
        <div class="ec-pro-details">
          <div><small>STUDENT ID</small><strong>${esc(c.studentId || "-")}</strong></div>
          <div><small>COURSE DURATION</small><strong>${esc(c.courseDurationDays || "-")} DAYS</strong></div>
          <div><small>TOTAL MARKS</small><strong>${esc(c.totalMarks ?? "-")} / 100</strong></div>
          <div><small>RESULT</small><strong>${esc(c.resultStatus || "PASS")}</strong></div>
        </div>
        <div class="ec-pro-bottom">
          <div class="ec-pro-sign">
            <div class="ec-pro-signline"></div>
            <strong>DIRECTOR</strong>
            <small>ONKAR COMPUTER IT INSTITUTE</small>
          </div>
          <div class="ec-pro-seal">
            <div>✦</div>
            <strong>INSTITUTE</strong>
            <span>VERIFIED</span>
            <div>✦</div>
          </div>
          <div class="ec-pro-verify">
            ${qr}
            <small>SCAN TO VERIFY</small>
          </div>
        </div>
        <div class="ec-pro-footer">
          <span>CERTIFICATE NO: ${esc(c.certificateNumber || "DEMO-ONKAR-0001")}</span>
          <span>ISSUE DATE: ${esc(date)}</span>
        </div>
        ${demo ? `<div class="ec-pro-watermark">DEMO COPY • NOT AN OFFICIAL CERTIFICATE</div>` : ""}
      </div>
    </div>
    <div class="ec-pro-actions">
      <button type="button" id="ecPrintProCertificate">Print Certificate</button>
      ${demo ? `<span>Demo Preview Only — No certificate has been issued.</span>` : ""}
    </div>`;

    $("ecCertificatePreview").scrollIntoView({ behavior: "smooth", block: "start" });

    const printButton = $("ecPrintProCertificate");
    if (printButton) {
        printButton.onclick = () => window.print();
    }
}

$("ecDemoCertificate").onclick = () => {
    const demoData = {
        instituteName: "ONKAR COMPUTER IT INSTITUTE",
        studentName: "DEMO STUDENT",
        studentId: "DEMO-STUDENT-001",
        courseName: "ADVANCE COMPUTER COURSE",
        courseDurationDays: 30,
        totalMarks: 92,
        percentage: 92,
        resultStatus: "PASS",
        certificateNumber: "DEMO-ONKAR-0001",
        completionDate: "2026-12-13T10:00:00.000Z",
        studentPhoto: "",
        studentSignature: "",
        qrCode: ""
    };
    renderProfessionalCertificate(demoData, true);
    $("ecLookupMsg").textContent = "Demo Preview opened. No real certificate was issued.";
};

$("ecCertificates").addEventListener("click", async e => {
    const b = e.target.closest("[data-certificate]");
    if (!b) return;

    try {
        const d = await api(
            "/api/certificate/verify/" + encodeURIComponent(b.dataset.certificate)
        );
        const c = d.certificate || d.data?.certificate;
        if (!c) throw Error("Certificate data not found.");
        renderProfessionalCertificate(c, false);
    } catch (err) {
        alert(err.message);
    }
});

$("ecFindCertificate").onclick = async () => {
    const n = $("ecCertificateNumber").value.trim();
    if (!n) {
        $("ecLookupMsg").textContent = "Enter Certificate Number.";
        return;
    }

    const b = $("ecFindCertificate");
    b.disabled = true;
    $("ecLookupMsg").textContent = "Searching...";

    try {
        const d = await api(
            "/api/certificate/verify/" + encodeURIComponent(n)
        );
        const c = d.certificate || d.data?.certificate;
        if (!c) throw Error("Certificate not found.");

        renderProfessionalCertificate(c, false);
        $("ecLookupMsg").textContent = "Certificate found. You can print it.";
    } catch (err) {
        $("ecLookupMsg").textContent = err.message;
        $("ecCertificatePreview").innerHTML = "";
    } finally {
        b.disabled = false;
    }
};;loadAdminCourses();addQuestion();loadCourseExams();loadStudents();loadPending();if(!isExamPage){loadCertificates();}
})();