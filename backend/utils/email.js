// utils/email.js
const nodemailer = require('nodemailer');
const QRCode = require('qrcode');

function createTransporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

function fillTemplate(template, guest, event) {
  const map = {
    '{{name}}': guest.name,
    '{{id}}': guest.id,
    '{{email}}': guest.email,
    '{{phone}}': guest.phone || '',
    '{{table}}': guest.table_no || 'TBD',
    '{{notes}}': guest.notes || '',
    '{{eventName}}': event.name,
    '{{date}}': event.date,
    '{{time}}': event.time,
    '{{venue}}': event.venue,
    '{{description}}': event.description || '',
  };
  return Object.entries(map).reduce((t, [k, v]) => t.replaceAll(k, v), template);
}

async function generateQRBuffer(guestId) {
  return QRCode.toBuffer(guestId, {
    errorCorrectionLevel: 'M',
    margin: 2,
    color: { dark: '#000000', light: '#ffffff' },
    width: 300,
  });
}

async function sendInvitation(guest, event) {
  const transporter = createTransporter();
  const qrBuffer = await generateQRBuffer(guest.id);

  const bodyText = fillTemplate(event.email_template, guest, event);
  const subject = fillTemplate(event.email_subject || 'Your Invitation to {{eventName}}', guest, event);

  const htmlBody = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Georgia, serif; background: #f5f0e8; margin: 0; padding: 20px; }
    .container { max-width: 600px; margin: 0 auto; background: #fff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.12); }
    .header { background: linear-gradient(135deg, #1a1a2e, #16213e); padding: 40px; text-align: center; }
    .header h1 { color: #c9a84c; font-size: 28px; margin: 0 0 8px; letter-spacing: 2px; }
    .header p { color: #a09070; margin: 0; font-size: 14px; }
    .body { padding: 36px 40px; }
    .body pre { font-family: Georgia, serif; font-size: 15px; line-height: 1.8; color: #333; white-space: pre-wrap; margin: 0 0 24px; }
    .qr-section { text-align: center; background: #f9f6f0; border-radius: 10px; padding: 24px; margin: 24px 0; }
    .qr-section img { width: 180px; height: 180px; }
    .qr-label { color: #666; font-size: 13px; margin-top: 10px; }
    .footer { background: #1a1a2e; padding: 20px 40px; text-align: center; color: #60587a; font-size: 12px; }
    .detail-row { display: flex; align-items: flex-start; gap: 10px; margin: 8px 0; font-size: 15px; color: #333; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>${event.name}</h1>
      <p>${event.date} &nbsp;·&nbsp; ${event.time} &nbsp;·&nbsp; ${event.venue}</p>
    </div>
    <div class="body">
      <pre>${fillTemplate(event.email_template, guest, event)}</pre>
      <div class="qr-section">
        <img src="cid:qrcode" alt="Your QR Code"/>
        <div class="qr-label">Present this QR code at the entrance<br><strong>${guest.id}</strong></div>
      </div>
    </div>
    <div class="footer">EventFlow &nbsp;·&nbsp; Powered by EventFlow Platform</div>
  </div>
</body>
</html>`;

  const info = await transporter.sendMail({
    from: process.env.EMAIL_FROM || `"EventFlow" <${process.env.SMTP_USER}>`,
    to: guest.email,
    subject,
    text: bodyText,
    html: htmlBody,
    attachments: [
      {
        filename: `invitation-qr-${guest.id}.png`,
        content: qrBuffer,
        cid: 'qrcode',
        contentType: 'image/png',
      },
    ],
  });
  return info;
}

async function sendBulkInvitations(guests, event, onProgress) {
  const results = { sent: 0, failed: 0, errors: [] };
  for (let i = 0; i < guests.length; i++) {
    try {
      await sendInvitation(guests[i], event);
      results.sent++;
    } catch (err) {
      results.failed++;
      results.errors.push({ guest: guests[i].name, error: err.message });
    }
    if (onProgress) onProgress(i + 1, guests.length, results);
    // Small delay to avoid SMTP rate limiting
    await new Promise(r => setTimeout(r, 150));
  }
  return results;
}

module.exports = { sendInvitation, sendBulkInvitations, generateQRBuffer, fillTemplate };
