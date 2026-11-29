'use strict';

const express = require('express');

const {
  register,
  activate,
  login,
  logout,
} = require('../controllers/authController');

const { authRequired, guestOnly } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/register', guestOnly, register);

router.get('/activate/:token', guestOnly, activate);

router.post('/login', guestOnly, login);

router.post('/logout', authRequired, logout);

module.exports = { router };
