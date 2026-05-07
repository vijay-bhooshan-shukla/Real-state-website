const sgMail = require("@sendgrid/mail");

sgMail.setApiKey(process.env.SENDGRID_API_KEY);

/**
 * Contact form email (separate from forgot-password)
 */
async function sendContactEmail({ to, subject, text }) {
  if (!to) throw new Error("CONTACT EMAIL: Missing 'to'");
  if (!subject) throw new Error("CONTACT EMAIL: Missing 'subject'");
  if (!text) throw new Error("CONTACT EMAIL: Missing 'text'");
  if (!process.env.FROM_EMAIL) throw new Error("CONTACT EMAIL: Missing FROM_EMAIL");
  if (!process.env.SENDGRID_API_KEY) throw new Error("CONTACT EMAIL: Missing SENDGRID_API_KEY");

  await sgMail.send({
    to,
    from: process.env.FROM_EMAIL,
    subject,
    text,
  });

  return true;
}

module.exports = { sendContactEmail };
