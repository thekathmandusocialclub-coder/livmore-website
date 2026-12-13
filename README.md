# LIVMORE

A Windows 95-style desktop for the Livmore lecture series. Visitors land on a teal desktop, open the
**LIVMORE** folder, browse to **Lectures at Livmore → 11th December**, and double-click
**Register for Lecture** to open the registration form.

It is a plain static site (HTML, CSS and JavaScript, no build step, no dependencies).

## Project structure

```
index.html      The desktop (boot screen, taskbar, start menu, registration form template)
style.css       All Windows 95 styling
app.js          Window manager, file explorer, start menu, and the registration script
classic.html    The previous website, kept as a working backup (open /classic)
assets/         Logos, payment QR code, event poster and schedule poster
backend/Code.gs Google Apps Script backend (optional update, see below)
vercel.json     Vercel settings (clean URLs)
```

## Deploy (GitHub + Vercel)

1. Extract this ZIP. It contains your existing git repository (`.git`) with the new files.
2. In the extracted folder, run:

   ```
   git add -A
   git commit -m "Windows 95 desktop redesign"
   git push
   ```

3. Vercel deploys automatically from `main`. There is no build command and no output directory:
   leave the framework preset as **Other**.
4. Open the deployment preview URL and do **one real test registration** (see the checklist below).

If you would rather preview before pushing to `main`, create a branch (`git checkout -b desktop`),
push it, and Vercel will give you a preview URL.

### Run it locally

Any static server works, for example:

```
python3 -m http.server 8000
```

then open http://localhost:8000.

## How the registration works (unchanged)

The registration form is the original one. Its submit script (inside `initRegistrationForm()` in `app.js`)
is the same code as in `classic.html`:

- Same Apps Script endpoint (`SCRIPT_URL`).
- Same payload: `name, email, phone, age, seats, occupation, paymentScreenshot, website`, plus a `token`.
- Same checks: required fields, age 18 or over, 1 to 10 seats, JPG/PNG/WebP screenshot under 5 MB, honeypot field.
- Same submission method: a hidden form POST to Apps Script. The browser then shows the Apps Script
  response page (Option A).

Only the HTML around the fields and the styling changed. All element IDs
(`registrationForm`, `name`, `email`, `phone`, `age`, `seats`, `occupation`, `screenshot`,
`website`, `submitButton`, `message`, `total`, `payAmount`) are the same. A new `Cancel` button
(`cancelButton`) just closes the window.

Ticket price and seat limit are the `TICKET_PRICE` and `MAX_SEATS` constants inside that script, and must
match `TICKET_PRICE` and `MAX_SEATS` in `Code.gs`.

## Optional: Windows-style confirmation page

`backend/Code.gs` is your current backend with one change: the page shown after submitting
("Registration Complete" / "Registration Unsuccessful") is now a Windows 95 dialog. The saving, emailing,
validation, columns and payload handling are untouched. To use it:

1. Open your Apps Script project and replace the code in `Code.gs` with `backend/Code.gs`.
2. Optionally set `WEBSITE_URL` near the top to your site address so the dialog gets an OK button.
3. **Deploy → Manage deployments → pencil icon → Version: New version → Deploy.**
   The web app URL stays the same.

If you skip this, registration works exactly as before, and the old-style confirmation page is shown.

## Editing content

| What | Where |
| --- | --- |
| Folder and file names, folder structure | `FS` object at the top of the explorer section in `app.js` |
| Lecture description, price notes, pricing disclaimer | `<template id="register-template">` in `index.html` |
| Posters | replace `assets/poster-event.jpg` and `assets/poster-schedule.jpg` |
| Payment QR code | replace `assets/qr.png` (keep it square) |
| Desktop icons | `DESKTOP` array in `app.js` |

The folder is named exactly `11th December`, as requested. The event details in the form
(Saturday, 5:00 PM, NPR 500) come from the existing website.

## Behaviour notes

- Click selects, double-click opens (on touch screens: tap twice). Windows can be dragged by their title bars,
  resized from the bottom-right corner, minimised, maximised and closed, and they appear on the taskbar.
- Each Explorer window has Back, Forward and Up buttons and an address bar with a path dropdown.
- The Start menu has shortcuts, a link to the classic site, and a Shut Down dialog (restart reloads the page).
- On screens 700px wide or less, windows open maximised so the form stays usable.
- The boot screen shows once per browser session and can be skipped with a click.

## Test checklist after deploying

1. Desktop loads; double-click LIVMORE → Lectures at Livmore → 11th December → Register for Lecture.
2. Drag, minimise, maximise and close windows; restore from the taskbar.
3. Try an age under 18: the form must refuse it.
4. Submit a real test registration with a small screenshot.
5. Check the new row in the Registrations sheet (Seats and Amount Due are filled; Amount Paid is blank),
   the file in the Drive folder, and the notification email.
6. Delete the test row.
