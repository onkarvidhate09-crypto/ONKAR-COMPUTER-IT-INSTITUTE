
document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("adminLoginForm");
    const message = document.getElementById("message");
    const loginBtn = document.getElementById("loginBtn");

    if (!form || !message || !loginBtn) return;

    form.addEventListener("submit", async (e) => {
        e.preventDefault();

        const username = form.elements["username"].value.trim();
        const password = form.elements["password"].value;

        if (!username || !password) {
            message.textContent = "Please enter username and password.";
            return;
        }

        loginBtn.disabled = true;
        loginBtn.textContent = "Logging in...";
        message.textContent = "";

        try {
            const response = await fetch("/api/admin/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "same-origin",
                body: JSON.stringify({ username, password })
            });

            const data = await response.json();

            if (!response.ok || data.success === false) {
                throw new Error(data.message || "Invalid username or password.");
            }

            message.style.color = "green";
            message.textContent = "Login successful!";

            window.location.href = "/admin/dashboard.html";

        } catch (error) {
            message.style.color = "red";
            message.textContent = error.message;

            loginBtn.disabled = false;
            loginBtn.textContent = "Login";
        }
    });
});
