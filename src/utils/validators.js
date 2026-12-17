import { ApiError } from '../exceptions/api.error.js';

const emailPattern = /^[\w.+-]+@([\w-]+\.){1,3}[a-zA-Z]{2,}$/;

export const normalizeEmail = (value) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export function validateEmail(value) {
  if (typeof value !== 'string' || !value) {
    return 'Email is required';
  }

  if (value.length > 254 || !emailPattern.test(value)) {
    return 'Email is not valid';
  }
}

export function validateCurrentPassword(value) {
  if (typeof value !== 'string' || !value.trim()) {
    return 'Password is required';
  }

  if (Buffer.byteLength(value, 'utf8') > 72) {
    return 'Password must not exceed 72 bytes';
  }
}

export function validatePassword(value) {
  const formatError = validateCurrentPassword(value);

  if (formatError) {
    return formatError;
  }

  if (value.length < 8) {
    return 'At least 8 characters';
  }

  if (!/[a-zA-Z]/.test(value)) {
    return 'Password must contain a letter';
  }

  if (!/\d/.test(value)) {
    return 'Password must contain a number';
  }
}

export function validateName(value) {
  if (typeof value !== 'string' || !value.trim()) {
    return 'Name is required';
  }

  if ([...value.trim()].length > 255 || value.includes('\0')) {
    return 'Use a valid name with at most 255 characters';
  }
}

export function validateFields(errors) {
  if (Object.values(errors).some(Boolean)) {
    throw ApiError.badRequest('Bad request', errors);
  }
}

export function validatePasswordChange(password, confirmation) {
  return {
    password: validatePassword(password),
    confirmation:
      password !== confirmation ? 'Passwords do not match' : undefined,
  };
}

export function validateLinkToken(token) {
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) {
    throw ApiError.badRequest('Invalid link token');
  }

  return token;
}
