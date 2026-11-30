'use strict';

const express = require('express');

const {
  register,
  activate,
  requestPasswordReset,
  resetPassword,
  login,
  logout,
} = require('../controllers/authController');

const { authRequired, guestOnly } = require('../middleware/authMiddleware');

const router = express.Router();

// Главная страница
router.get('/', (req, res) => {
  res.send(`
    <h1>Auth App</h1>
    <p><a href="/register">Register</a></p>
    <p><a href="/login">Login</a></p>
    <p><a href="/forgot-password">Forgot password?</a></p>
  `);
});

// Страница регистрации
router.get('/register', guestOnly, (req, res) => {
  res.send(`
    <h1>Registration</h1>

    <form action="/register" method="POST">
      <label>Name:</label>
      <input type="text" name="name" required>

      <br><br>

      <label>Email:</label>
      <input type="email" name="email" required>

      <br><br>

      <label>Password:</label>
      <input type="password" name="password" required>

      <p>
        Password must contain at least 8 characters,
        uppercase and lowercase letters, a number and a special character.
      </p>

      <button type="submit">Register</button>
    </form>

    <p><a href="/login">Already have an account? Login</a></p>
  `);
});

// Страница входа
router.get('/login', guestOnly, (req, res) => {
  res.send(`
    <h1>Login</h1>

    <form action="/login" method="POST">
      <label>Email:</label>
      <input type="email" name="email" required>

      <br><br>

      <label>Password:</label>
      <input type="password" name="password" required>

      <br><br>

      <button type="submit">Login</button>
    </form>

    <p><a href="/register">Create an account</a></p>
    <p><a href="/forgot-password">Forgot password?</a></p>
  `);
});

// Страница запроса восстановления пароля
router.get('/forgot-password', guestOnly, (req, res) => {
  res.send(`
    <h1>Forgot password?</h1>

    <form action="/forgot-password" method="POST">
      <label>Email:</label>
      <input type="email" name="email" required>

      <br><br>

      <button type="submit">Send reset link</button>
    </form>

    <p><a href="/login">Back to Login</a></p>
  `);
});

// Обработка запроса восстановления пароля
router.post('/forgot-password', guestOnly, requestPasswordReset);

// Страница ввода нового пароля
router.get('/reset-password/:token', guestOnly, (req, res) => {
  const { token } = req.params;

  res.send(`
    <h1>Reset password</h1>

    <form action="/reset-password/${encodeURIComponent(token)}" method="POST">
      <label>New password:</label>
      <input type="password" name="password" required>

      <br><br>

      <label>Confirm new password:</label>
      <input type="password" name="confirmation" required>

      <br><br>

      <button type="submit">Reset password</button>
    </form>
  `);
});

// Обработка нового пароля
router.post('/reset-password/:token', guestOnly, resetPassword);

// Обработка регистрации и входа
router.post('/register', guestOnly, register);
router.post('/login', guestOnly, login);

// Активация и выход
router.get('/activate/:token', guestOnly, activate);
router.post('/logout', authRequired, logout);

module.exports = { router };
