'use strict';

const {
  getString,
  normalizeEmail,
  validateName,
  validateEmail,
  validatePassword,
  hasErrors,
} = require('../src/utils/validation');

describe('validation', () => {
  it('should return only strings from getString', () => {
    expect(getString('text')).toBe('text');
    expect(getString(['a', 'b'])).toBe('');
    expect(getString(undefined)).toBe('');
  });

  it('should normalize email', () => {
    expect(normalizeEmail('  User@Mail.COM ')).toBe('user@mail.com');
    expect(normalizeEmail(null)).toBe('');
  });

  it('should validate name', () => {
    expect(validateName('Artem')).toBeNull();
    expect(validateName('')).toBe('Name is required');
    expect(validateName('a'.repeat(101))).toMatch('at most 100');
  });

  it('should validate email', () => {
    expect(validateEmail('user@mail.com')).toBeNull();
    expect(validateEmail('')).toBe('Email is required');
    expect(validateEmail('user@mail')).toBe('Email is not valid');
    expect(validateEmail('user mail@mail.com')).toBe('Email is not valid');
  });

  it('should accept a password that meets all rules', () => {
    expect(validatePassword('Secret123')).toBeNull();
  });

  it('should reject a password that breaks any rule', () => {
    expect(validatePassword('')).toBe('Password is required');
    expect(validatePassword('Sec123')).toMatch('From 8 to 72 characters');
    expect(validatePassword('A1'.repeat(37))).toMatch('8 to 72');
    expect(validatePassword('SECRET123')).toMatch('lowercase');
    expect(validatePassword('secret123')).toMatch('uppercase');
    expect(validatePassword('SecretWord')).toMatch('digit');
  });

  it('should detect errors in an errors object', () => {
    expect(hasErrors({ name: null, email: null })).toBe(false);
    expect(hasErrors({ name: null, email: 'Email is required' })).toBe(true);
  });
});
