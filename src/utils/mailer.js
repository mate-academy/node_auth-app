import 'dotenv/config';
import nodemailer from 'nodemailer';

export const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export const sendActivationMail = async (to, token) => {
  const link = `${process.env.CLIENT_URL}/activate/${token}`;

  await transporter.sendMail({
    from: process.env.SMTP_USER,
    to,
    subject: 'Activate your account',
    html: `<a href="${link}">${link}</a>`,
  });
};

export const sendResetMail = async (to, token) => {
  const link = `${process.env.CLIENT_URL}/reset-password/${token}`;

  await transporter.sendMail({
    from: process.env.SMTP_USER,
    to,
    subject: 'Reset your password',
    html: `<a href="${link}">${link}</a>`,
  });
};

export const sendEmailChangeMail = async (to, token) => {
  const link = `${process.env.CLIENT_URL}/confirm-email/${token}`;

  await transporter.sendMail({
    from: process.env.SMTP_USER,
    to,
    subject: 'Confirm your new email',
    html: `<a href="${link}">${link}</a>`,
  });
};

export const sendEmailChangedNotice = async (to, newEmail) => {
  await transporter.sendMail({
    from: process.env.SMTP_USER,
    to,
    subject: 'Your email was changed',
    html: `<p>Your account email was changed to ${newEmail}.</p>`,
  });
};
