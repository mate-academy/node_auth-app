'use strict';

require('dotenv').config({ quiet: true });

const PORT = Number(process.env.PORT) || 3000;

const REQUIRED_ENV = [
  'JWT_ACCESS_SECRET',
  'JWT_REFRESH_SECRET',
  'SMTP_HOST',
  'SMTP_PORT',
];

const getMissingEnv = () => REQUIRED_ENV.filter((name) => !process.env[name]);

module.exports = {
  PORT,
  APP_URL: process.env.APP_URL || `http://localhost:${PORT}`,
  IS_PRODUCTION: process.env.NODE_ENV === 'production',
  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET,
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET,
  ACCESS_TOKEN_TTL: 10 * 60,
  REFRESH_TOKEN_TTL: 30 * 24 * 60 * 60,
  RESET_TOKEN_TTL: 60 * 60,
  EMAIL_CHANGE_TOKEN_TTL: 24 * 60 * 60,
  SMTP_HOST: process.env.SMTP_HOST,
  SMTP_PORT: Number(process.env.SMTP_PORT),
  SMTP_USER: process.env.SMTP_USER,
  SMTP_PASSWORD: process.env.SMTP_PASSWORD,
  SMTP_FROM: process.env.SMTP_FROM || process.env.SMTP_USER,
  getMissingEnv,
};
