const sgMail = require("@sendgrid/mail");

sgMail.setApiKey(process.env.SENDGRID_API_KEY);

async function sendEmail({ to, subject, html, text }) {
  if (!to) throw new Error("Missing: to");
  if (!subject) throw new Error("Missing: subject");
  if (!html && !text) throw new Error("Missing: html/text");

  const msg = {
    to,
    from: process.env.FROM_EMAIL,
    subject,
    text: text || undefined,
    html: html || undefined,
  };

  await sgMail.send(msg);
}

module.exports = { sendEmail };

