const sgMail = require('@sendgrid/mail');

if (process.env.SENDGRID_API_KEY) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
}

// Sends the 6-digit password reset code to the user's email via SendGrid.
//
// Dev fallback: if SENDGRID_API_KEY isn't set yet, this logs the code to the
// console instead of emailing it, so you can test the whole reset flow before
// creating a SendGrid account / verifying a sender. Once SENDGRID_API_KEY and
// SENDGRID_FROM_EMAIL are set in .env, real emails go out automatically —
// nothing else to change.
async function sendPasswordResetEmail(to, code) {
  if (!process.env.SENDGRID_API_KEY) {
    console.log(`[dev fallback — no SENDGRID_API_KEY set] Password reset code for ${to}: ${code}`);
    return;
  }

  await sgMail.send({
    to,
    from: process.env.SENDGRID_FROM_EMAIL,
    subject: 'Your SpendWise password reset code',
    text: `Your SpendWise password reset code is ${code}. It expires in 15 minutes. If you didn't request this, you can safely ignore this email.`,
    html: `
      <div style="font-family: -apple-system, Helvetica, Arial, sans-serif; max-width: 420px; margin: 0 auto;">
        <p>Your SpendWise password reset code is:</p>
        <p style="font-size: 32px; font-weight: 700; letter-spacing: 6px; margin: 16px 0;">${code}</p>
        <p style="color: #64748B; font-size: 13px;">
          This code expires in 15 minutes. If you didn't request this, you can safely ignore this email.
        </p>
      </div>
    `,
  });
}

module.exports = {sendPasswordResetEmail};
