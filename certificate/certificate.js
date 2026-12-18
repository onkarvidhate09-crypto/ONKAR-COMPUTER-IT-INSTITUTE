const form = document.getElementById("certificateForm");
const message = document.getElementById("message");
const button = document.getElementById("verifyBtn");
const result = document.getElementById("certificateResult");
const numberInput = document.getElementById("certificateNumber");

numberInput.required = false;
numberInput.placeholder = "Enter Certificate Number";

const idLabel = document.createElement("label");
idLabel.htmlFor = "studentId";
idLabel.textContent = "Student ID";
const idInput = document.createElement("input");
idInput.id = "studentId";
idInput.placeholder = "Or enter Student ID";
idInput.autocomplete = "off";
form.insertBefore(idLabel, button);
form.insertBefore(idInput, button);

function addText(parent, label, value) {
  const p = document.createElement("p");
  const strong = document.createElement("strong");
  strong.textContent = label + ": ";
  const span = document.createElement("span");
  span.textContent = value == null || value === "" ? "-" : String(value);
  p.append(strong, span);
  parent.appendChild(p);
}

function renderCertificate(c, qr) {
  result.replaceChildren();
  result.className = "result certificate-sheet";
  const heading = document.createElement("h2");
  heading.textContent = c.instituteName || "ONKAR COMPUTER IT INSTITUTE";
  result.appendChild(heading);

  const sub = document.createElement("h3");
  sub.textContent = "COURSE COMPLETION CERTIFICATE";
  result.appendChild(sub);

  const layout = document.createElement("div");
  layout.className = "certificate-layout";
  const details = document.createElement("div");
  details.className = "certificate-details";

  const identity = document.createElement("div");
  identity.className = "student-identity";

  if (c.studentPhoto) {
    const photo = document.createElement("img");
    photo.className = "student-photo";
    photo.src = c.studentPhoto;
    photo.alt = "Student photo";
    identity.appendChild(photo);
  }

  addText(details, "Student Name", c.studentName);
  addText(details, "Student ID", c.studentId);
  addText(details, "Course", c.courseName);
  addText(details, "Course Duration", c.courseDurationDays ? c.courseDurationDays + " Days" : "-");
  addText(details, "Certificate Number", c.certificateNumber);
  addText(details, "Total Marks", c.totalMarks == null ? "-" : c.totalMarks + " / 100");
  addText(details, "Percentage", c.percentage == null ? "-" : c.percentage + "%");
  addText(details, "Result", c.resultStatus || (c.status === "active" ? "PASS" : c.status));
  addText(details, "Completion Date", c.completionDate ? new Date(c.completionDate).toLocaleDateString("en-IN") : "-");

  if (c.studentSignature) {
    const signWrap = document.createElement("div");
    signWrap.className = "signature-wrap";
    const sign = document.createElement("img");
    sign.src = c.studentSignature;
    sign.alt = "Student signature";
    sign.className = "student-signature";
    signWrap.append(sign);
    const caption = document.createElement("small");
    caption.textContent = "Student Signature";
    signWrap.append(caption);
    identity.append(signWrap);
  }
  details.appendChild(identity);

  const qrSide = document.createElement("aside");
  qrSide.className = "certificate-qr";
  if (qr) {
    const qrImg = document.createElement("img");
    qrImg.src = qr;
    qrImg.alt = "Scan to verify this certificate";
    qrSide.appendChild(qrImg);
  }
  const qrCaption = document.createElement("p");
  qrCaption.textContent = "SCAN TO VERIFY";
  qrSide.appendChild(qrCaption);
  const stamp = document.createElement("div");
  stamp.className = "stamp-space";
  stamp.textContent = "Institute Stamp";
  qrSide.appendChild(stamp);

  layout.append(details, qrSide);
  result.appendChild(layout);
  const footer = document.createElement("p");
  footer.className = "certificate-footer";
  footer.textContent = "ONKAR COMPUTER IT INSTITUTE";
  result.appendChild(footer);

  const print = document.createElement("button");
  print.type = "button";
  print.className = "print-button";
  print.textContent = "Print Certificate";
  print.onclick = () => window.print();
  result.appendChild(print);
  result.hidden = false;
}

async function lookup() {
  const number = numberInput.value.trim();
  const studentId = idInput.value.trim();
  if (!number && !studentId) {
    message.textContent = "Enter Certificate Number or Student ID.";
    message.style.color = "red";
    return;
  }

  button.disabled = true;
  button.textContent = "Searching...";
  message.textContent = "";
  result.hidden = true;

  try {
    let certificate;
    let qr = "";
    let response;

    if (number) {
      response = await fetch("/api/certificate/verify/" + encodeURIComponent(number));
      const data = await response.json();
      if (!response.ok || !data.certificate) throw new Error(data.message || "Certificate not found.");
      certificate = data.certificate;
      qr = certificate.qrCode || "";
      if (data.valid === false) throw new Error("This certificate is not active.");
    } else {
      response = await fetch("/api/certificate/student/" + encodeURIComponent(studentId));
      const data = await response.json();
      if (!response.ok || !data.certificate) throw new Error(data.message || "Certificate not found.");
      certificate = data.certificate;
      const qrResponse = await fetch("/api/certificate/verify/" + encodeURIComponent(certificate.certificateNumber));
      const qrData = await qrResponse.json();
      if (qrResponse.ok && qrData.certificate) qr = qrData.certificate.qrCode || "";
    }

    renderCertificate(certificate, qr);
    message.textContent = "Certificate verified successfully.";
    message.style.color = "green";
  } catch (error) {
    message.textContent = error.message || "Unable to verify certificate.";
    message.style.color = "red";
  } finally {
    button.disabled = false;
    button.textContent = "Verify Certificate";
  }
}

form.addEventListener("submit", event => {
  event.preventDefault();
  lookup();
});

const params = new URLSearchParams(window.location.search);
const qrNumber = params.get("number");
if (qrNumber) {
  numberInput.value = qrNumber;
  lookup();
}
