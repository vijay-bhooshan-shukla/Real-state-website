require("dotenv").config();
const { sendEmail } = require("./utils/sendEmail");

(async () => {
  try {
    const to = process.env.TO_EMAIL || process.env.FROM_EMAIL;

    console.log("FROM_EMAIL =", process.env.FROM_EMAIL);
    console.log("TO_EMAIL   =", process.env.TO_EMAIL);
    console.log("Using TO   =", to);

    await sendEmail({
      to,
      subject: "SendGrid API Test",
      html: "<h2>SendGrid API Working ✅</h2>",
    });

    console.log("✅ EMAIL SENT SUCCESSFULLY");
  } catch (err) {
    console.error("❌ EMAIL FAILED:", err.response?.body || err.message);
  }
})();

