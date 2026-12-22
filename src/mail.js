
async function sendEmail({ to, subject, html }) {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.MAIL_FROM;

  if (!apiKey || !senderEmail) {
    console.log(`[mail] BREVO_API_KEY or MAIL_FROM is not set. E-mail to ${to}: ${subject}\n${html}`);
    return;
  }

  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': apiKey, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      sender: { email: senderEmail, name: process.env.MAIL_FROM_NAME || 'User Admin' },
      to: [{ email: to }],
      subject,
      htmlContent: html,
    }),
  });
  if (!response.ok) {
    throw new Error(`Brevo responded ${response.status}: ${await response.text()}`);
  }
}

function sendVerificationEmail(user, verifyUrl) {
  return sendEmail({
    to: user.email,
    subject: 'Confirm your e-mail',
    html: `<p>Hello, ${escapeHtml(user.name)}!</p>
           <p>Please confirm your e-mail address by opening this link:</p>
           <p><a href="${verifyUrl}">${verifyUrl}</a></p>`,
  });
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
}

module.exports = { sendVerificationEmail };
