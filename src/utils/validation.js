'use strict';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_NAME_LENGTH = 100;
const MAX_EMAIL_LENGTH = 254;

const PASSWORD_RULES = [
  {
    text: 'From 8 to 72 characters',
    test: (value) => value.length >= 8 && value.length <= 72,
  },
  {
    text: 'At least one lowercase letter',
    test: (value) => /[a-z]/.test(value),
  },
  {
    text: 'At least one uppercase letter',
    test: (value) => /[A-Z]/.test(value),
  },
  {
    text: 'At least one digit',
    test: (value) => /\d/.test(value),
  },
];

const getString = (value) => (typeof value === 'string' ? value : '');

const normalizeEmail = (value) => getString(value).trim().toLowerCase();

const validateName = (name) => {
  if (!name) {
    return 'Name is required';
  }

  if (name.length > MAX_NAME_LENGTH) {
    return `Name must be at most ${MAX_NAME_LENGTH} characters`;
  }

  return null;
};

const validateEmail = (email) => {
  if (!email) {
    return 'Email is required';
  }

  if (email.length > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.test(email)) {
    return 'Email is not valid';
  }

  return null;
};

const validatePassword = (password) => {
  if (!password) {
    return 'Password is required';
  }

  const failedRule = PASSWORD_RULES.find((rule) => !rule.test(password));

  return failedRule ? `Password rule is not met: ${failedRule.text}` : null;
};

const hasErrors = (errors) => Object.values(errors).some(Boolean);

module.exports = {
  PASSWORD_RULES,
  getString,
  normalizeEmail,
  validateName,
  validateEmail,
  validatePassword,
  hasErrors,
};
