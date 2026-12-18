# ONKAR ONLINE SERVICES — Computer Course Learning System

## Files are separated so you can edit them
- `public/index.html` — page structure and text
- `public/style.css` — colours, spacing and layout
- `public/app.js` — browser-side interactions
- `server.js` — login, registration, lessons, exam and certificate logic
- `package.json` — dependencies and run commands

## Run on Windows
1. Install Node.js LTS.
2. Extract this folder.
3. Open this folder in VS Code.
4. Terminal > New Terminal, then run:
   `npm install`
   `npm start`
5. Open `http://localhost:3000`

## First admin login
Username: `admin`
Password: `Onkar@123`
Change this before using real student information. For this starter version, admin password can be configured before first run with environment variable `ADMIN_PASSWORD`.

## How certificate works
Student must complete all 30 lessons, take the online exam, and score at least 35%. Then the certificate screen appears immediately and can be printed or saved as PDF from the browser print dialog.

## Note
This is a local starter version, not a production-ready public website. Before public deployment, configure a strong `SESSION_SECRET`, HTTPS, secure cookie settings, a proper database, backups and an admin password change process. Keep student information private.
