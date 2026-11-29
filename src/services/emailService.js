'use strict';

const nodemailer = require('nodemailer');

async function sendActivationEmail(email, activationToken) {
  const testAccount = await nodemailer.createTestAccount();

  const transporter = nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    secure: false,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass,
    },
  });

  const activationUrl = `http://localhost:3000/auth/activate/${activationToken}`;

  const info = await transporter.sendMail({
    from: '"Auth App" <auth@example.com>',
    to: email,
    subject: 'Activate your account',
    html: `
      <h2>Welcome to Auth App!</h2>
      <p>Click the link below to activate your account:</p>
      <a href="${activationUrl}">Activate account</a>
      <p>This link expires in 24 hours.</p>
    `,
  });

  // eslint-disable-next-line no-console
  console.log('Activation email sent!');
  // eslint-disable-next-line no-console
  console.log('Preview URL:', nodemailer.getTestMessageUrl(info));

  return info;
}

module.exports = { sendActivationEmail };
