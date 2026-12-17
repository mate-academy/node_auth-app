'use strict';

process.env.JWT_ACCESS_SECRET = 'test-access-secret';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret';

const request = require('supertest');
const { createServer } = require('../src/createServer');

describe('pages', () => {
  let app;

  beforeAll(() => {
    app = createServer();
  });

  it('should redirect the main page to login for guests', async () => {
    const response = await request(app).get('/');

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe('/login');
  });

  it('should show the sign up page with password rules', async () => {
    const response = await request(app).get('/register');

    expect(response.status).toBe(200);
    expect(response.text).toContain('From 8 to 72 characters');
    expect(response.text).toContain('At least one digit');
  });

  it('should show the login page', async () => {
    const response = await request(app).get('/login');

    expect(response.status).toBe(200);
    expect(response.text).toContain('action="/login"');
  });

  it('should show the password reset page', async () => {
    const response = await request(app).get('/password-reset');

    expect(response.status).toBe(200);
    expect(response.text).toContain('action="/password-reset"');
  });

  it('should show validation errors on sign up', async () => {
    const response = await request(app)
      .post('/register')
      .type('form')
      .send({ name: ' ', email: 'wrong', password: 'short' });

    expect(response.status).toBe(400);
    expect(response.text).toContain('Name is required');
    expect(response.text).toContain('Email is not valid');
    expect(response.text).toContain('From 8 to 72 characters');
  });

  it('should validate email on password reset', async () => {
    const response = await request(app)
      .post('/password-reset')
      .type('form')
      .send({ email: 'wrong' });

    expect(response.status).toBe(400);
    expect(response.text).toContain('Email is not valid');
  });

  it('should redirect guests from profile to login', async () => {
    const response = await request(app).get('/profile');

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe('/login');
  });

  it('should not allow guests to log out', async () => {
    const response = await request(app).post('/logout');

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe('/login');
  });

  it('should clear invalid auth cookies', async () => {
    const response = await request(app)
      .get('/profile')
      .set('Cookie', ['accessToken=broken', 'refreshToken=broken']);

    expect(response.status).toBe(302);
    expect(response.headers.location).toBe('/login');
    expect(response.headers['set-cookie'].join(';')).toContain('accessToken=;');
  });

  it('should return 404 for unknown pages', async () => {
    const response = await request(app).get('/unknown/page');

    expect(response.status).toBe(404);
    expect(response.text).toContain('Page not found');
  });

  it('should serve styles', async () => {
    const response = await request(app).get('/styles.css');

    expect(response.status).toBe(200);
  });
});
