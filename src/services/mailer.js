'use strict';
/* eslint-disable no-console */

const nodemailer = require('nodemailer');

const APP_URL = process.env.APP_URL || 'http://localhost:3000';
const useSmtp = Boolean(process.env.SMTP_HOST);

const smtpOptions = {
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD,
  },
};

const transporter = useSmtp
  ? nodemailer.createTransport(smtpOptions)
  : nodemailer.createTransport({ jsonTransport: true });

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function send({ to, subject, html }) {
  await transporter.sendMail({
    from: process.env.MAIL_FROM || 'Auth App <no-reply@example.com>',
    to,
    subject,
    html,
  });

  if (!useSmtp) {
    console.log(`\n--- Email to ${to}: ${subject}\n${html}\n---\n`);
  }
}

function sendActivationEmail(email, token) {
  const link = `${APP_URL}/activate/${token}`;

  return send({
    to: email,
    subject: 'Activate your account',
    html: `<h1>Welcome!</h1>
      <p>Open this link to activate your account:</p>
      <p><a href="${link}">${link}</a></p>`,
  });
}

function sendResetEmail(email, token) {
  const link = `${APP_URL}/reset-password/${token}`;

  return send({
    to: email,
    subject: 'Reset your password',
    html: `<p>Open this link to set a new password (valid for 1 hour):</p>
      <p><a href="${link}">${link}</a></p>
      <p>If you did not ask for this, just ignore this email.</p>`,
  });
}

function sendEmailChangedNotice(oldEmail, newEmail) {
  return send({
    to: oldEmail,
    subject: 'Your email was changed',
    html: `<p>The email of your account was changed to
      <b>${escapeHtml(newEmail)}</b>.</p>
      <p>If you did not do this, contact support right away.</p>`,
  });
}

module.exports = {
  sendActivationEmail,
  sendResetEmail,
  sendEmailChangedNotice,
};
