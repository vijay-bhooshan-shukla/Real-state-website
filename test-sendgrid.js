require('dotenv').config();
const sgMail = require('@sendgrid/mail');

(async () => {
  try {
    sgMail.setApiKey(process.env.SENDGRID_API_KEY);

    const msg = {
      to: process.env.TO_EMAIL || 'modern.properties15@gmail.com',
      from: process.env.FROM_EMAIL,
      subject: 'SendGrid Test (Server)',
      text: 'SendGrid is working from the server.',
    };

    const [res] = await sgMail.send(msg);
    console.log('✅ SENT status=', res.statusCode);
  } catch (e) {
    console.log('❌ FAILED');
    console.log('message=', e.message);
    console.log('statusCode=', e.response?.statusCode);
    console.log('body=', JSON.stringify(e.response?.body, null, 2));
    process.exit(1);
  }
})();
