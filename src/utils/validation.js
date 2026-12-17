'use strict';

const PASSWORD_RULES = [
  { test: (p) => p.length >= 8, message: 'At least 8 characters' },
  { test: (p) => /[a-z]/.test(p), message: 'At least one lowercase letter' },
  { test: (p) => /[A-Z]/.test(p), message: 'At least one uppercase letter' },
  { test: (p) => /\d/.test(p), message: 'At least one digit' },
];

function field(value) {
  return typeof value === 'string' ? value : '';
}

function passwordErrors(password, label = 'Password') {
  return PASSWORD_RULES.filter((rule) => !rule.test(password)).map(
    (rule) => `${label}: ${rule.message.toLowerCase()}`,
  );
}

function normalizeEmail(email) {
  return field(email).trim().toLowerCase();
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

module.exports = {
  PASSWORD_RULES,
  field,
  passwordErrors,
  normalizeEmail,
  isValidEmail,
};
