const twilio = require("twilio");

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

function getAdminPhone() {
  const to = process.env.ADMIN_PHONE;
  if (!to) throw new Error("CONTACT TWILIO: Missing ADMIN_PHONE");
  return to;
}

function getFromPhone() {
  const from = process.env.TWILIO_PHONE_NUMBER;
  if (!from) throw new Error("CONTACT TWILIO: Missing TWILIO_PHONE_NUMBER");
  return from;
}

async function sendContactSMS(message, to = getAdminPhone()) {
  return client.messages.create({
    body: message,
    from: getFromPhone(),
    to,
  });
}

async function makeContactCall(
  message = "New contact request. Please check your email.",
  to = getAdminPhone()
) {
  const twiml = `<Response><Say voice="alice">${message}</Say></Response>`;
  return client.calls.create({
    twiml,
    from: getFromPhone(),
    to,
  });
}

module.exports = { sendContactSMS, makeContactCall };
