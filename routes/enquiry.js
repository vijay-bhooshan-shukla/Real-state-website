const express = require("express");
const sgMail = require("@sendgrid/mail");

const router = express.Router();

sgMail.setApiKey(process.env.SENDGRID_API_KEY);

const safe = (v = "") => String(v).replace(/[<>]/g, "").trim();

router.post("/enquiry", async (req, res) => {
  try {
    const { name, email, phone, message } = req.body || {};

    if (!name || !email || !message) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    if (!process.env.FROM_EMAIL || !process.env.TO_EMAIL) {
      return res.status(500).json({ message: "Email env not configured" });
    }

    const html = `
      <h2>New Booking Enquiry - Modern Properties</h2>
      <p><b>Name:</b> ${safe(name)}</p>
      <p><b>Email:</b> ${safe(email)}</p>
      <p><b>Phone:</b> ${safe(phone || "-")}</p>
      <p><b>Message:</b><br/>${safe(message).replace(/\n/g, "<br/>")}</p>
    `;

await sgMail.send({
  to: process.env.TO_EMAIL,
  from: {
    email: process.env.FROM_EMAIL,
    name: "Modern Properties Website"
  },
  subject: "New Booking Enquiry - Website",
  html,
  replyTo: {
    email: safe(email),
    name: safe(name)
  }
});

    return res.json({ ok: true });
  } catch (err) {
    console.error("SENDGRID ERROR:", err?.response?.body || err);
    return res.status(500).json({ message: "Email send failed" });
  }
});

module.exports = router;

