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

// Отправка письма для активации аккаунта
async function sendActivationEmail(email, activationToken) {
  const activationUrl =
    `${process.env.APP_URL || 'http://localhost:3000'}` +
    `/activate/${activationToken}`;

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

// Отправка письма для восстановления пароля
async function sendPasswordResetEmail(email, resetToken) {
  const resetUrl =
    `${process.env.APP_URL || 'http://localhost:3000'}` +
    `/reset-password/${resetToken}`;

  const info = await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: email,
    subject: 'Password reset',
    html: `
      <h2>Password reset</h2>
      <p>We received a request to reset your password.</p>
      <p>Click the link below to choose a new password:</p>
      <a href="${resetUrl}">Reset password</a>
      <p>This link expires in 1 hour.</p>
      <p>If you did not request a password reset, ignore this email.</p>
    `,
  });

  // eslint-disable-next-line no-console
  console.log('Password reset email sent:', info.messageId);

  return info;
}

// Уведомление старого email об изменении адреса
async function sendEmailChangeNotification(oldEmail, newEmail) {
  const info = await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: oldEmail,
    subject: 'Your email address has been changed',
    html: `
      <h2>Email address changed</h2>
      <p>The email address associated with your account has been changed.</p>
      <p>New email address: <strong>${newEmail}</strong></p>
      <p>If you did not make this change, please contact support.</p>
    `,
  });

  // eslint-disable-next-line no-console
  console.log('Email change notification sent:', info.messageId);

  return info;
}

module.exports = {
  sendActivationEmail,
  sendPasswordResetEmail,
  sendEmailChangeNotification,
};
