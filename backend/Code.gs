// =====================================================
// LIVMORE REGISTRATION BACKEND  (Google Apps Script)
// =====================================================

const SPREADSHEET_ID = "1gYzxfbnU2lKPWXTs0o9KJOC4WeFsqrfbm1C433bUgi4";
const NOTIFICATION_EMAIL = "thekathmandusocialclub@gmail.com";

const SHEET_NAME = "Registrations";
const DRIVE_FOLDER_NAME = "Livmore Payment Screenshots";

// Seats and pricing — keep these in step with the website
const TICKET_PRICE = 500;   // NPR per seat
const MAX_SEATS = 10;

// Optional: your website address (e.g. "https://livmore.com").
// If filled in, the confirmation page shows a "Back to Livmore" link.
const WEBSITE_URL = "";

// Spreadsheet columns, in order. A–H already exist; I–K are added automatically.
const HEADERS = [
  "Timestamp",          // A
  "Name",               // B
  "Email",              // C
  "Phone",              // D
  "Occupation",         // E
  "Payment Screenshot", // F
  "Payment Status",     // G
  "Age",                // H
  "Seats",              // I
  "Amount Due (NPR)",   // J  (filled automatically: seats x price)
  "Amount Paid (NPR)"   // K  (leave blank, you fill this in by hand)
];

function doPost(e) {
  let token = "";

  try {
    const payload = e.parameter.payload;
    token = e.parameter.token || "";

    if (!payload) {
      throw new Error("Registration data is missing.");
    }

    const data = JSON.parse(payload);

    if (data.website) {
      throw new Error("Invalid submission.");
    }

    const name = String(data.name || "").trim();
    const email = String(data.email || "").trim();
    const phone = String(data.phone || "").trim();
    const occupation = String(data.occupation || "").trim();
    const screenshot = String(data.paymentScreenshot || "");

    // AGE VALIDATION — SERVER SIDE
    const ageInput = data.age;
    const ageText = String(ageInput ?? "").trim();
    const age = Number(ageText);

    if (!ageText || !Number.isInteger(age)) {
      throw new Error("Please enter a valid age.");
    }

    if (age < 18) {
      throw new Error("You must be at least 18 years old to register for Livmore.");
    }

    // SEATS VALIDATION — SERVER SIDE
    const seatsText = String(data.seats ?? "").trim();
    const seats = Number(seatsText);

    if (!seatsText || !Number.isInteger(seats) || seats < 1 || seats > MAX_SEATS) {
      throw new Error("Please choose between 1 and " + MAX_SEATS + " seats.");
    }

    const amountDue = seats * TICKET_PRICE;

    // REQUIRED FIELD VALIDATION
    if (!name || !email || !phone || !screenshot) {
      throw new Error("Please complete all required fields.");
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error("Please enter a valid email address.");
    }

    if (screenshot.length > 7 * 1024 * 1024) {
      throw new Error("Screenshot is too large.");
    }

    const match = screenshot.match(
      /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/
    );

    if (!match) {
      throw new Error("Invalid screenshot. Use JPG, PNG, or WebP.");
    }

    // UPLOAD SCREENSHOT
    const imageBytes = Utilities.base64Decode(match[2]);

    const extension = match[1] === "image/jpeg"
      ? "jpg"
      : match[1].split("/")[1];

    const blob = Utilities.newBlob(
      imageBytes,
      match[1],
      "Livmore-" + Date.now() + "." + extension
    );

    const folder = getOrCreateFolder_();
    const file = folder.createFile(blob);

    // SAVE REGISTRATION
    const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = spreadsheet.getSheetByName(SHEET_NAME);

    if (!sheet) {
      sheet = spreadsheet.insertSheet(SHEET_NAME);
    }

    if (sheet.getLastRow() === 0) {
      sheet.appendRow(HEADERS);
    } else {
      // Add any missing headers (Age, Seats, Amount Due, Amount Paid)
      // without shifting the existing columns
      for (let i = 7; i < HEADERS.length; i++) {
        ensureHeader_(sheet, i + 1, HEADERS[i]);
      }
    }

    sheet.appendRow([
      new Date(),
      name,
      email,
      phone,
      occupation,
      file.getUrl(),
      "Pending verification",
      age,
      seats,
      amountDue,
      ""   // Amount Paid — filled in manually
    ]);

    // SEND NOTIFICATION EMAIL
    try {
      MailApp.sendEmail({
        to: NOTIFICATION_EMAIL,
        subject: "New Livmore Registration: " + name,
        body:
          "A new Livmore registration has been received.\n\n" +
          "Name: " + name + "\n" +
          "Email: " + email + "\n" +
          "Phone: " + phone + "\n" +
          "Age: " + age + "\n" +
          "Occupation: " + (occupation || "Not provided") + "\n" +
          "Seats: " + seats + "\n" +
          "Amount due: NPR " + amountDue + "\n\n" +
          "Payment screenshot: " + file.getUrl() + "\n\n" +
          "Payment status: Pending verification."
      });
    } catch (emailError) {
      console.error("Email notification failed: " + emailError.message);
    }

    return sendResult_(true, "Registration saved successfully.", token, {
      name: name,
      seats: seats,
      amountDue: amountDue
    });

  } catch (error) {
    console.error(error);
    return sendResult_(false, error.message, token, null);
  }
}

function ensureHeader_(sheet, column, title) {
  const cell = sheet.getRange(1, column);
  const existing = String(cell.getValue()).trim();

  if (!existing) {
    cell.setValue(title);
  } else if (existing !== title) {
    throw new Error(
      "Could not add the \"" + title + "\" column. Please check column " +
      column + " of the sheet."
    );
  }
}

function escapeHtml_(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function sendResult_(success, message, token, info) {
  const title = success
    ? "Registration Complete"
    : "Registration Unsuccessful";

  const heading = success
    ? "Thank you for registering."
    : "We couldn't process your registration.";

  let details;
  let summary = "";

  if (success && info) {
    const seatWord = info.seats === 1 ? "seat" : "seats";
    details =
      "We've received your registration, " + escapeHtml_(info.name.split(" ")[0]) +
      ". We will manually verify your payment before confirming your ticket.";
    summary =
      '<div class="box">' +
        '<div class="line"><b>Seats reserved</b><span>' + info.seats + ' ' + seatWord + '</span></div>' +
        '<div class="line"><b>To be verified</b><span>NPR ' + info.amountDue.toLocaleString("en-US") + '</span></div>' +
        '<div class="line"><b>Event</b><span>Saturday, doors open at 5:00 PM</span></div>' +
      '</div>';
  } else if (success) {
    details = "We will manually verify your payment before confirming your ticket.";
  } else {
    details =
      "Your registration could not be completed. " + escapeHtml_(message);
  }

  const footnote = success
    ? "You can now close this page or return to the Livmore website."
    : "Please return to the Livmore website and try again.";

  const button = WEBSITE_URL
    ? '<a class="btn" href="' + escapeHtml_(WEBSITE_URL) + '" target="_top">' + (success ? "OK" : "Back") + '</a>'
    : "";

  const iconSvg = success
    ? '<svg width="32" height="32" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#000"/><circle cx="16" cy="16" r="13" fill="#ffffe1"/><circle cx="16" cy="16" r="11" fill="#000080"/><path fill="#fff" d="M14 8h4v4h-4zM14 14h4v10h-4z"/></svg>'
    : '<svg width="32" height="32" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#000"/><circle cx="16" cy="16" r="13" fill="#c0c0c0"/><circle cx="16" cy="16" r="11" fill="#e00000"/><path fill="#fff" d="M10 12l2-2 4 4 4-4 2 2-4 4 4 4-2 2-4-4-4 4-2-2 4-4z"/></svg>';

  const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <title>${title}</title>
      <style>
        * { box-sizing: border-box; }
        html, body { height: 100%; margin: 0; }
        body {
          background: #008080;
          color: #000;
          font: 12px/1.4 "MS Sans Serif", "Microsoft Sans Serif", Tahoma, Verdana, sans-serif;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px 12px 46px;
        }
        .win {
          width: 100%;
          max-width: 440px;
          padding: 3px;
          background: #c0c0c0;
          box-shadow: inset -1px -1px #0a0a0a, inset 1px 1px #dfdfdf, inset -2px -2px #808080, inset 2px 2px #fff;
        }
        .title {
          display: flex;
          align-items: center;
          height: 20px;
          padding: 2px 3px;
          background: #000080;
          color: #fff;
          font-weight: bold;
        }
        .x {
          margin-left: auto;
          width: 16px;
          height: 14px;
          background: #c0c0c0;
          color: #000;
          text-align: center;
          line-height: 12px;
          box-shadow: inset -1px -1px #0a0a0a, inset 1px 1px #fff, inset -2px -2px #808080, inset 2px 2px #dfdfdf;
        }
        .content { padding: 18px 16px 12px; }
        .row { display: flex; gap: 14px; align-items: flex-start; }
        .row svg { flex: none; }
        h1 { margin: 2px 0 8px; font-size: 13px; }
        p { margin: 0 0 10px; }
        .box {
          margin: 14px 0 6px;
          padding: 8px 10px;
          background: #fff;
          box-shadow: inset -1px -1px #fff, inset 1px 1px #808080, inset -2px -2px #dfdfdf, inset 2px 2px #0a0a0a;
        }
        .line { display: flex; gap: 10px; padding: 2px 0; }
        .line b { flex: 0 0 110px; }
        .actions { display: flex; justify-content: center; margin-top: 14px; min-height: 26px; }
        .btn {
          display: inline-block;
          min-width: 80px;
          padding: 5px 14px;
          background: #c0c0c0;
          color: #000;
          text-align: center;
          text-decoration: none;
          outline: 1px solid #000;
          box-shadow: inset -1px -1px #0a0a0a, inset 1px 1px #fff, inset -2px -2px #808080, inset 2px 2px #dfdfdf;
        }
        .status {
          margin: 6px 3px 3px;
          padding: 2px 6px;
          box-shadow: inset 1px 1px #808080, inset -1px -1px #fff;
          color: #000;
        }
        .taskbar {
          position: fixed;
          left: 0; right: 0; bottom: 0;
          height: 30px;
          padding: 3px 2px 2px;
          display: flex;
          align-items: center;
          gap: 4px;
          background: #c0c0c0;
          border-top: 1px solid #dfdfdf;
          box-shadow: inset 0 1px 0 #fff;
        }
        .start {
          height: 24px;
          padding: 0 8px;
          display: flex;
          align-items: center;
          gap: 5px;
          font-weight: bold;
          box-shadow: inset -1px -1px #0a0a0a, inset 1px 1px #fff, inset -2px -2px #808080, inset 2px 2px #dfdfdf;
        }
        .flag { width: 16px; height: 14px; background:
          linear-gradient(#f00 0 0) 0 0 / 7px 6px no-repeat,
          linear-gradient(#0a0 0 0) 8px 0 / 7px 6px no-repeat,
          linear-gradient(#00f 0 0) 0 7px / 7px 6px no-repeat,
          linear-gradient(#ff0 0 0) 8px 7px / 7px 6px no-repeat; }
        .task {
          height: 24px;
          padding: 0 10px;
          display: flex;
          align-items: center;
          font-weight: bold;
          background: repeating-conic-gradient(#c0c0c0 0 25%, #fff 0 50%) 0 0 / 2px 2px;
          box-shadow: inset -1px -1px #fff, inset 1px 1px #0a0a0a, inset -2px -2px #dfdfdf, inset 2px 2px #808080;
        }
        .tray {
          margin-left: auto;
          height: 24px;
          padding: 0 10px;
          display: flex;
          align-items: center;
          box-shadow: inset 1px 1px #808080, inset -1px -1px #fff;
        }
      </style>
    </head>
    <body>
      <div class="win" role="alertdialog" aria-labelledby="h">
        <div class="title"><span>${title}</span><span class="x">x</span></div>
        <div class="content">
          <div class="row">
            ${iconSvg}
            <div>
              <h1 id="h">${heading}</h1>
              <p>${details}</p>
            </div>
          </div>
          ${summary}
          <div class="actions">${button}</div>
        </div>
        <div class="status">${footnote}</div>
      </div>
      <div class="taskbar">
        <div class="start"><span class="flag"></span>Start</div>
        <div class="task">LIVMORE</div>
        <div class="tray" id="clock"></div>
      </div>
      <script>
        (function () {
          var d = new Date();
          var h = d.getHours() % 12 || 12;
          var m = ("0" + d.getMinutes()).slice(-2);
          document.getElementById("clock").textContent = h + ":" + m + (d.getHours() < 12 ? " AM" : " PM");
        })();
      </script>
    </body>
    </html>
  `;

  return HtmlService.createHtmlOutput(html)
    .setTitle(title)
    .addMetaTag("viewport", "width=device-width, initial-scale=1");
}

function getOrCreateFolder_() {
  const properties = PropertiesService.getScriptProperties();

  let folderId = properties.getProperty("LIVMORE_FOLDER_ID");

  if (folderId) {
    return DriveApp.getFolderById(folderId);
  }

  const folder = DriveApp.createFolder(DRIVE_FOLDER_NAME);

  properties.setProperty("LIVMORE_FOLDER_ID", folder.getId());

  return folder;
}
