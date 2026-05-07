// routes/contact.js
const express = require("express");
const router = express.Router();

const ContactRequest = require("../models/ContactRequest");
const dbConnect = require("../utils/db");
const { sendContactEmail } = require("../utils/contactEmail");
const { sendContactSMS, makeContactCall } = require("../utils/twilioContactNotify");

// GET /contact
router.get("/", (req, res) => {
  return res.render("partials/contact", {
    user: req.user || null,
    errors: [],
    success: null,
 requestId: null,
    old: {},
  });
});

// POST /contact
router.post("/", async (req, res) => {
  await dbConnect();
  try {
    const data = {
      firstName: (req.body.firstName || "").trim(),
      lastName: (req.body.lastName || "").trim(),
      phone: (req.body.phone || "").trim(),
      email: (req.body.email || "").trim(),

      streetAddress: (req.body.streetAddress || "").trim(),
      city: (req.body.city || "").trim(),
      state: (req.body.state || "").trim(),
      zipCode: (req.body.zipCode || "").trim(),

      serviceDetails: (req.body.serviceDetails || "").trim(),
      cleaningType: (req.body.cleaningType || "").trim(),
      arrivalTime: (req.body.arrivalTime || "").trim(), // MUST match model
    };

    // Validate required fields
    const missingFields = Object.entries(data)
      .filter(([_, v]) => !v)
      .map(([k]) => k);

    if (missingFields.length > 0) {
      return res.status(400).render("partials/contact", {
        user: req.user || null,
        success: null,
 requestId: null,
        errors: ["All fields are required."],
        old: data,
      });
    }

    // 1) Save to DB
    const saved = await ContactRequest.create(data);

    // Prepare message for Email/SMS/Call
    const messageText =
      `New Contact Request (ID: ${saved._id})\n` +
      `Name: ${data.firstName} ${data.lastName}\n` +
      `Phone: ${data.phone}\n` +
      `Email: ${data.email}\n` +
      `Address: ${data.streetAddress}, ${data.city}, ${data.state} ${data.zipCode}\n` +
      `Cleaning: ${data.cleaningType}\n` +
      `Arrival: ${data.arrivalTime}\n` +
      `Details: ${data.serviceDetails}`;

    const notifyErrors = [];

    // 2) Email (don’t block DB success if email fails)
    try {
  await sendContactEmail({
    to: process.env.ADMIN_EMAIL,
    subject: "New Contact Request - Modern Properties",
    text: messageText,
  });
} catch (e) {
  console.log("CONTACT EMAIL ERROR:", e);
  notifyErrors.push("Email failed");
}
    // 3) SMS
    try {
      await sendContactSMS(
  `New request: ${data.firstName} ${data.lastName}, ${data.phone}, ${data.cleaningType}, ${data.arrivalTime}`
);
    } catch (e) {
      console.log("SMS ERROR:", e);
      notifyErrors.push("SMS failed");
    }

    // 4) Call
    try {
           await makeContactCall(
  `New contact request from ${data.firstName} ${data.lastName}. Please check admin email.`
);

    } catch (e) {
      console.log("CALL ERROR:", e);
      notifyErrors.push("Call failed");
    }

    const successMsg =
      notifyErrors.length === 0
        ? "✅ Request submitted successfully! Email, SMS & Call sent."
        : `✅ Request submitted & saved. But: ${notifyErrors.join(", ")}.`;

    return res.render("partials/contact", {
      user: req.user || null,
      success: successMsg,
 requestId: saved._id,
      errors: [],
      old: {},
    });
  } catch (err) {
    console.log("CONTACT ERROR:", err);

    return res.status(500).render("partials/contact", {
      user: req.user || null,
      success: null,
  requestId: null,
      errors: ["Something went wrong. Please try again."],
      old: req.body || {},
    });
  }
});

module.exports = router;

