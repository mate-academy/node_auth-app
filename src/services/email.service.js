import nodemailer from 'nodemailer';
import { config } from '../utils/config.js';

const smtpPort = Number(process.env.SMTP_PORT || 1025);
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || '127.0.0.1',
  port: smtpPort,
  secure: smtpPort === 465,
  requireTLS: config.production && smtpPort !== 465,
  auth: process.env.SMTP_USER
    ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
    : undefined,
  connectionTimeout: 10_000,
  socketTimeout: 15_000,
});

function send(to, subject, text) {
  return transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER || 'auth@example.test',
    to,
    subject,
    text,
  });
}

function link(path, token) {
  return new URL(`/${path}/${token}`, config.clientOrigin).href;
}

function queue(to, subject, text) {
  // Mail delivery can fail after commit. A retry should issue a new link.
  setImmediate(() => {
    send(to, subject, text).catch(() => {
      console.warn('Account email delivery failed');
    });
  });
}

export const emailService = {
  queueActivation(email, token) {
    queue(
      email,
      'Account activation',
      `Activate your account within 24 hours: ${link('activate', token)}`,
    );
  },

  queuePasswordReset(email, token) {
    queue(
      email,
      'Password reset',
      `If you requested a password reset, use this link within 30 minutes: ${link('reset-password', token)}`,
    );
  },

  sendEmailChange(email, token) {
    return send(
      email,
      'Confirm email change',
      `Confirm your new email within 30 minutes: ${link('confirm-email-change', token)}`,
    );
  },

  queueEmailChangeRequested(oldEmail, newEmail) {
    queue(
      oldEmail,
      'Email change requested',
      `A request was made to change your account email to ${newEmail}. Contact support if you did not make this request.`,
    );
  },

  queueEmailChanged(oldEmail, newEmail) {
    queue(
      oldEmail,
      'Your account email changed',
      `Your account email was changed to ${newEmail}. Contact support if you did not make this change.`,
    );
  },
};
