const twilio = require("twilio");
const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);

async function sendSMS({ to, body }) {
  return client.messages.create({
    from: process.env.TWILIO_FROM_NUMBER,
    to,
    body,
  });
}

async function makeCall({ to, message }) {
  const safeMsg = (message || "New service request received.").replace(/&/g, "and");
  const twiml = `<Response><Say voice="alice">${safeMsg}</Say></Response>`;

  return client.calls.create({
    from: process.env.TWILIO_FROM_NUMBER,
    to,
    twiml,
  });
}

module.exports = { sendSMS, makeCall };
