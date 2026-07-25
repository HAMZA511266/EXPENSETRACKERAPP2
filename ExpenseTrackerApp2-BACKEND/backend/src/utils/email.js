const nodemailer = require('nodemailer');

let cachedTransporter = null;
let usingEthereal = false;

// Lazily creates (and caches) a transporter. If SMTP_HOST etc. are set in
// .env, we use your real email provider. Otherwise we auto-create a free
// Ethereal Email test account — nothing actually gets delivered anywhere,
// but nodemailer gives back a preview URL you can open in a browser to see
// the email exactly as it would have looked. This means forgot-password
// works immediately with zero setup; swap in real SMTP creds whenever
// you're ready to send real emails.
async function getTransporter() {
  if (cachedTransporter) return cachedTransporter;

  if (process.env.SMTP_HOST) {
    cachedTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    usingEthereal = false;
  } else {
    // Race against a timeout — if this network is slow/unreliable for
    // external DNS/connections (as seen earlier with MongoDB Atlas), don't
    // let the whole request hang indefinitely waiting on it.
    const testAccount = await Promise.race([
      nodemailer.createTestAccount(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Ethereal account creation timed out')), 8000)),
    ]);
    cachedTransporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {user: testAccount.user, pass: testAccount.pass},
    });
    usingEthereal = true;
    console.log('No SMTP_HOST configured — using a temporary Ethereal test inbox for emails.');
  }

  return cachedTransporter;
}

// Sends the 6-digit reset code. Returns a previewUrl when using Ethereal AND
// it succeeded. If email sending fails for any reason (including Ethereal's
// account-creation call itself failing due to network restrictions), this
// NEVER throws — it just logs the raw code to the console instead, so
// forgot-password always works locally even with no working outbound email
// path at all.
async function sendResetCodeEmail(toEmail, code) {
  try {
    const transporter = await getTransporter();

    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || '"SpendWise" <no-reply@spendwise.app>',
      to: toEmail,
      subject: 'Your SpendWise password reset code',
      text: `Your password reset code is ${code}. It expires in 15 minutes. If you didn't request this, you can ignore this email.`,
      html: `
        <div style="font-family:sans-serif;max-width:420px;margin:0 auto;">
          <h2>Reset your SpendWise password</h2>
          <p>Use this code in the app to reset your password. It expires in 15 minutes.</p>
          <div style="font-size:32px;font-weight:800;letter-spacing:6px;background:#F1F5F9;padding:16px 24px;border-radius:12px;text-align:center;margin:20px 0;">
            ${code}
          </div>
          <p style="color:#64748B;font-size:13px;">If you didn't request this, you can safely ignore this email.</p>
        </div>
      `,
    });

    const previewUrl = usingEthereal ? nodemailer.getTestMessageUrl(info) : null;
    if (previewUrl) console.log('Reset email preview:', previewUrl);

    return {previewUrl, devCode: null};
  } catch (err) {
    // Network unreachable, Ethereal down, SMTP misconfigured, etc. — don't
    // let any of that break the request. Print the code directly instead.
    console.log('─────────────────────────────────────────────');
    console.log(`Could not send email (${err.message}).`);
    console.log(`Password reset code for ${toEmail}: ${code}`);
    console.log('─────────────────────────────────────────────');
    return {previewUrl: null, devCode: code};
  }
}

module.exports = {sendResetCodeEmail};
