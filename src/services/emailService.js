'use strict';

const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD,
  },
});

async function sendActivationEmail(email, activationToken) {
  const activationUrl =
    `${process.env.APP_URL || 'http://localhost:3000'}` +
    `/auth/activate/${activationToken}`;

  const info = await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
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
  console.log('Activation email sent:', info.messageId);

  return info;
}

module.exports = {
  sendActivationEmail,
};
