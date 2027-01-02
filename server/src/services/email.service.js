import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD,
  },
});

export function send({ email, subject, html }) {
  return transporter.sendMail({
    to: email,
    subject,
    html,
  });
}

function sendActivationEmail(email, token) {
  const href = `${process.env.CLIENT_HOST}/confirm-email/${token}`;
  const html = `
  <h1>Activate account</h1>
  <a href="${href}">${href}</a>
  `;

  return send({
    email,
    html,
    subject: 'Activate',
  });
}

function sendResetPasswordEmail(email, token) {
  const href = `${process.env.CLIENT_HOST}/reset-password/${token}`;
  const html = `
  <h1>Reset password</h1>
  <p>Click the link below to set a new password:</p>
  <a href="${href}">${href}</a>
  `;

  return send({
    email,
    html,
    subject: 'Reset password',
  });
}

function sendEmailChangedNotification(oldEmail, newEmail) {
  const html = `
  <h1>Email address changed</h1>
  <p>Your account email was changed from <b>${oldEmail}</b> to <b>${newEmail}</b>.</p>
  <p>If you did not make this change, please contact support immediately.</p>
  `;

  return send({
    email: oldEmail,
    html,
    subject: 'Your email was changed',
  });
}

function sendEmailChangeConfirmation(newEmail, token) {
  const href = `${process.env.CLIENT_HOST}/confirm-email-change/${token}`;
  const html = `
  <h1>Confirm your new email</h1>
  <p>Click the link below to confirm your new email address:</p>
  <a href="${href}">${href}</a>
  `;

  return send({
    email: newEmail,
    html,
    subject: 'Confirm new email',
  });
}

export const emailService = {
  sendActivationEmail,
  sendResetPasswordEmail,
  sendEmailChangedNotification,
  sendEmailChangeConfirmation,
  send,
};
