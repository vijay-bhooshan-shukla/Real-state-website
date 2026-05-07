const sgMail = require("@sendgrid/mail");
const nodemailer = require("nodemailer");
const { google } = require("googleapis");

module.exports = async function sendEmail({ to, subject, html }) {
  // ✅ If SendGrid enabled (server)
  if (process.env.EMAIL_PROVIDER === "sendgrid") {
    sgMail.setApiKey(process.env.SENDGRID_API_KEY);
console.log("SENDGRID DEBUG => to:", to, "| type:", typeof to, "| from:", process.env.FROM_EMAIL);
    await sgMail.send({
      to,
      from: {
  email: process.env.FROM_EMAIL,
  name: "Modern Properties"
},

      subject,
      html,
    });

    return true;
  }

  // ✅ Fallback: Gmail OAuth2 (local/dev)
  const oAuth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );

  oAuth2Client.setCredentials({ refresh_token: process.env.GOOGLE_REFRESH_TOKEN });

  const accessToken = await oAuth2Client.getAccessToken();

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      type: "OAuth2",
      user: process.env.GMAIL_USER,
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      refreshToken: process.env.GOOGLE_REFRESH_TOKEN,
      accessToken: accessToken.token,
    },
    connectionTimeout: 15000,
    socketTimeout: 20000,
  });

  await transporter.sendMail({
    from: process.env.GMAIL_USER,
    to,
    subject,
    html,
  });

  return true;
};

