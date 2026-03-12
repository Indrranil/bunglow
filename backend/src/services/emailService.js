// backend/src/services/emailService.js
const nodemailer = require('nodemailer');
const { helpers } = require('../db');

let transporter = null;

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  return transporter;
}

// Get all active owner emails from DB mailing list
async function getOwnerEmails() {
  return helpers.getMailingList().map(m => m.email);
}

// ─── TEMPLATE HELPERS ─────────────────────────────────────────────
function baseHtml(title, body) {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: 'Segoe UI', sans-serif; background: #f7f8fc; margin: 0; padding: 20px; }
    .card { background: white; border-radius: 16px; padding: 28px; max-width: 600px; margin: 0 auto; box-shadow: 0 4px 20px rgba(0,0,0,0.08); }
    .header { background: linear-gradient(135deg, #1a1a2e, #0f3460); color: white; padding: 24px 28px; border-radius: 12px; margin-bottom: 24px; }
    .header h1 { margin: 0; font-size: 22px; }
    .header p { margin: 6px 0 0; opacity: 0.7; font-size: 13px; }
    .metric { display: inline-block; background: #f0f4ff; border-radius: 12px; padding: 14px 20px; margin: 8px 8px 8px 0; }
    .metric .val { font-size: 24px; font-weight: 800; color: #1a1a2e; }
    .metric .lbl { font-size: 12px; color: #888; }
    table { width: 100%; border-collapse: collapse; margin: 16px 0; }
    th { background: #f7f8fc; padding: 10px 12px; text-align: left; font-size: 12px; color: #888; border-bottom: 2px solid #f0f0f0; }
    td { padding: 10px 12px; font-size: 13px; border-bottom: 1px solid #f5f5f5; }
    .badge { display: inline-block; padding: 3px 10px; border-radius: 20px; font-size: 11px; font-weight: 700; }
    .badge-green { background: #e8f8f1; color: #27ae60; }
    .badge-red { background: #fdedec; color: #e74c3c; }
    .badge-orange { background: #fef0e7; color: #e67e22; }
    .alert-box { background: #fff3cd; border-left: 4px solid #f39c12; padding: 14px 18px; border-radius: 8px; margin: 16px 0; }
    .footer { text-align: center; font-size: 11px; color: #bbb; margin-top: 24px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <h1>🏡 Bungalow Manager</h1>
      <p>${title}</p>
    </div>
    ${body}
    <div class="footer">This is an automated message from your Bungalow Manager system.</div>
  </div>
</body>
</html>`;
}

// ─── EMAIL SENDERS ─────────────────────────────────────────────────

async function sendMonthlyExpenseReport(summary, month, year) {
  const recipients = await getOwnerEmails();
  if (!recipients.length) return;

  const total = summary.reduce((sum, s) => sum + s.total, 0);
  const rows = summary.map(s => `
    <tr>
      <td>${s.category}</td>
      <td style="font-weight:700;">₹${s.total.toLocaleString('en-IN')}</td>
      <td>${s.count} entries</td>
    </tr>
  `).join('');

  const body = `
    <p>Here is your property expense summary for <strong>${month} ${year}</strong>.</p>
    <div>
      <div class="metric"><div class="val">₹${total.toLocaleString('en-IN')}</div><div class="lbl">Total Monthly Expense</div></div>
    </div>
    <table>
      <tr><th>Category</th><th>Amount</th><th>Entries</th></tr>
      ${rows}
    </table>
    <p>Login to the app for full details and photo proofs.</p>
  `;

  return getTransporter().sendMail({
    from: `"Bungalow Manager" <${process.env.SMTP_USER}>`,
    to: recipients.join(', '),
    subject: `🏡 Monthly Expense Report — ${month} ${year}`,
    html: baseHtml(`Monthly Expense Report — ${month} ${year}`, body),
  });
}

async function sendWeeklyCaretakerReport(stats, weekRange) {
  const recipients = await getOwnerEmails();
  if (!recipients.length) return;

  const pct = stats.total > 0 ? Math.round((stats.done / stats.total) * 100) : 0;
  const badgeClass = pct >= 90 ? 'badge-green' : pct >= 70 ? 'badge-orange' : 'badge-red';

  const body = `
    <p>Weekly performance report for your caretaker — <strong>${weekRange}</strong>.</p>
    <div>
      <div class="metric"><div class="val">${pct}%</div><div class="lbl">Task Completion Rate</div></div>
      <div class="metric"><div class="val">${stats.done}/${stats.total}</div><div class="lbl">Tasks Done</div></div>
      <div class="metric"><div class="val">${stats.leave_days || 0}</div><div class="lbl">Leave Days</div></div>
    </div>
    <p>Status: <span class="badge ${badgeClass}">${pct >= 90 ? '⭐ Excellent' : pct >= 70 ? '⚠️ Average' : '❌ Needs Attention'}</span></p>
    <p>View task logs and photo proofs in the app dashboard.</p>
  `;

  return getTransporter().sendMail({
    from: `"Bungalow Manager" <${process.env.SMTP_USER}>`,
    to: recipients.join(', '),
    subject: `📋 Weekly Caretaker Report — ${weekRange}`,
    html: baseHtml(`Weekly Caretaker Report`, body),
  });
}

async function sendServiceAlert(item, daysUntilDue) {
  const recipients = await getOwnerEmails();
  if (!recipients.length) return;

  const urgency = daysUntilDue <= 1 ? '🚨 TODAY' : daysUntilDue <= 3 ? '⚠️ SOON' : '📅 UPCOMING';
  const body = `
    <div class="alert-box">
      <strong>${urgency}: Service Due — ${item.name}</strong>
    </div>
    <table>
      <tr><td><strong>Item</strong></td><td>${item.name}</td></tr>
      <tr><td><strong>Location</strong></td><td>${item.location || 'N/A'}</td></tr>
      <tr><td><strong>Service Due</strong></td><td>${item.next_service_date}</td></tr>
      <tr><td><strong>Days Until Due</strong></td><td>${daysUntilDue} days</td></tr>
      <tr><td><strong>Category</strong></td><td>${item.category}</td></tr>
    </table>
    <p>Please schedule the service in the app to track costs and set the next reminder.</p>
  `;

  return getTransporter().sendMail({
    from: `"Bungalow Manager" <${process.env.SMTP_USER}>`,
    to: recipients.join(', '),
    subject: `${urgency} Service Due: ${item.name}`,
    html: baseHtml('Service Reminder', body),
  });
}

async function sendBillReminder(bill, daysUntilDue) {
  const recipients = await getOwnerEmails();
  if (!recipients.length) return;

  const body = `
    <div class="alert-box">
      <strong>💳 Bill Due in ${daysUntilDue} days: ${bill.name}</strong>
    </div>
    <table>
      <tr><td><strong>Bill</strong></td><td>${bill.name}</td></tr>
      <tr><td><strong>Expected Amount</strong></td><td>₹${(bill.amount || 0).toLocaleString('en-IN')}</td></tr>
      <tr><td><strong>Due Date</strong></td><td>${daysUntilDue === 0 ? 'TODAY' : `In ${daysUntilDue} days`}</td></tr>
      <tr><td><strong>Last Paid</strong></td><td>${bill.last_paid_date || 'Never'}</td></tr>
    </table>
    <p>Mark as paid in the app once payment is done.</p>
  `;

  return getTransporter().sendMail({
    from: `"Bungalow Manager" <${process.env.SMTP_USER}>`,
    to: recipients.join(', '),
    subject: `💳 Bill Reminder: ${bill.name} due in ${daysUntilDue} days`,
    html: baseHtml('Bill Payment Reminder', body),
  });
}

async function sendGasCylinderAlert(cylinderNo, type, details) {
  const recipients = await getOwnerEmails();
  if (!recipients.length) return;

  const body = `
    <div class="alert-box">
      <strong>🔥 Gas Cylinder ${cylinderNo} — ${type}</strong>
    </div>
    <table>
      ${Object.entries(details).map(([k,v]) => `<tr><td><strong>${k}</strong></td><td>${v}</td></tr>`).join('')}
    </table>
    <p>Log a refill in the app once cylinder is refilled to reset the reminder cycle.</p>
  `;

  return getTransporter().sendMail({
    from: `"Bungalow Manager" <${process.env.SMTP_USER}>`,
    to: recipients.join(', '),
    subject: `🔥 Gas Cylinder Alert: Cylinder ${cylinderNo} ${type}`,
    html: baseHtml('Gas Cylinder Alert', body),
  });
}

async function sendMeterReadingReminder(caretakerEmail, caretakerName) {
  const body = `
    <p>नमस्कार ${caretakerName}! 🙏</p>
    <p><strong>आजचे वीज मीटर रीडिंग अजून टाकले नाही.</strong></p>
    <p>Hello ${caretakerName}! Today's electricity meter reading has not been uploaded yet.</p>
    <p>Please open the app and upload the meter photo now. ⚡</p>
  `;

  return getTransporter().sendMail({
    from: `"Bungalow Manager" <${process.env.SMTP_USER}>`,
    to: caretakerEmail,
    subject: `⚡ Meter Reading Reminder — आजचे मीटर रीडिंग टाका`,
    html: baseHtml('Meter Reading Reminder', body),
  });
}

async function sendCustomNotification(recipients, subject, title, body) {
  if (!Array.isArray(recipients)) recipients = [recipients];
  return getTransporter().sendMail({
    from: `"Bungalow Manager" <${process.env.SMTP_USER}>`,
    to: recipients.join(', '),
    subject,
    html: baseHtml(title, `<p>${body}</p>`),
  });
}

module.exports = {
  sendMonthlyExpenseReport,
  sendWeeklyCaretakerReport,
  sendServiceAlert,
  sendBillReminder,
  sendGasCylinderAlert,
  sendMeterReadingReminder,
  sendCustomNotification,
};
