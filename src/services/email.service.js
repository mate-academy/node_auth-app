'use strict';

const nodemailer = require('nodemailer');
const {
  APP_URL,
  SMTP_HOST,
  SMTP_PORT,
  SMTP_USER,
  SMTP_PASSWORD,
  SMTP_FROM,
} = require('../config');

const transporter = nodemailer.createTransport({
  host: SMTP_HOST,
  port: SMTP_PORT,
  secure: SMTP_PORT === 465,
  auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASSWORD } : undefined,
});

const escapeHtml = (value) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const send = ({ to, subject, html }) =>
  transporter.sendMail({
    from: SMTP_FROM,
    to,
    subject,
    html,
  });

const sendActivationEmail = (email, token) => {
  const link = `${APP_URL}/activate/${token}`;

  return send({
    to: email,
    subject: 'Activate your account',
    html: `
      <p>Thanks for signing up!</p>
      <p>Open this link to activate your account:</p>
      <p><a href="${link}">${link}</a></p>
    `,
  });
};

const sendPasswordResetEmail = (email, token) => {
  const link = `${APP_URL}/password-reset/${token}`;

  return send({
    to: email,
    subject: 'Password reset',
    html: `
      <p>We received a request to reset your password.</p>
      <p>Open this link within an hour to set a new one:</p>
      <p><a href="${link}">${link}</a></p>
      <p>If it was not you, just ignore this email.</p>
    `,
  });
};

const sendEmailChangeConfirmation = (email, token) => {
  const link = `${APP_URL}/confirm-email/${token}`;

  return send({
    to: email,
    subject: 'Confirm your new email',
    html: `
      <p>Open this link to confirm your new email:</p>
      <p><a href="${link}">${link}</a></p>
    `,
  });
};

const sendEmailChangedNotice = (oldEmail, newEmail) =>
  send({
    to: oldEmail,
    subject: 'Your email was changed',
    html: `
      <p>The email of your account was changed to ${escapeHtml(newEmail)}.</p>
      <p>If it was not you, reset your password right away.</p>
    `,
  });

module.exports = {
  sendActivationEmail,
  sendPasswordResetEmail,
  sendEmailChangeConfirmation,
  sendEmailChangedNotice,
};
