'use strict';

const express = require('express');
const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const { User } = require('../models/User');
const { requireAuth, requireGuest } = require('../middlewares/auth');
const {
  field,
  passwordErrors,
  normalizeEmail,
  isValidEmail,
} = require('../utils/validation');
const { createToken, hashToken } = require('../utils/tokens');
const { logIn, logOut } = require('../utils/session');
const mailer = require('../services/mailer');

const router = express.Router();
const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;

router.get('/', (req, res) => {
  res.redirect(req.user ? '/profile' : '/login');
});

// ---------- Registration ----------

router.get('/register', requireGuest, (req, res) => {
  res.render('register', { errors: [], values: {} });
});

router.post('/register', requireGuest, async (req, res) => {
  const name = field(req.body.name).trim();
  const email = normalizeEmail(req.body.email);
  const password = field(req.body.password);
  const errors = [];

  if (!name) {
    errors.push('Name is required');
  }

  if (!isValidEmail(email)) {
    errors.push('Email is not valid');
  }

  errors.push(...passwordErrors(password));

  if (!errors.length && (await User.findOne({ where: { email } }))) {
    errors.push('A user with this email already exists');
  }

  if (errors.length) {
    return res.status(422).render('register', {
      errors,
      values: { name, email },
    });
  }

  const { token, hash } = createToken();

  await User.create({
    name,
    email,
    passwordHash: await bcrypt.hash(password, 10),
    activationTokenHash: hash,
  });

  await mailer.sendActivationEmail(email, token);

  res.render('message', {
    title: 'Check your email',
    message:
      `We sent an activation link to ${email}. ` +
      'Open it to activate your account.',
  });
});

// ---------- Activation ----------

router.get('/activate/:token', requireGuest, async (req, res) => {
  const user = await User.findOne({
    where: { activationTokenHash: hashToken(req.params.token) },
  });

  if (!user) {
    return res.status(404).render('message', {
      title: 'Activation failed',
      message: 'This activation link is invalid or was already used.',
    });
  }

  user.isActive = true;
  user.activationTokenHash = null;
  await user.save();

  await logIn(req, user);
  res.redirect('/profile');
});

// ---------- Login / Logout ----------

router.get('/login', requireGuest, (req, res) => {
  res.render('login', { error: null, values: {} });
});

router.post('/login', requireGuest, async (req, res) => {
  const email = normalizeEmail(req.body.email);
  const password = field(req.body.password);
  const user = await User.findOne({ where: { email } });
  const isValid = user && (await bcrypt.compare(password, user.passwordHash));

  if (!isValid) {
    return res.status(401).render('login', {
      error: 'Wrong email or password',
      values: { email },
    });
  }

  if (!user.isActive) {
    return res.status(403).render('login', {
      error:
        'Your account is not active yet. ' +
        'Please check your email and open the activation link.',
      values: { email },
    });
  }

  await logIn(req, user);
  res.redirect('/profile');
});

router.post('/logout', requireAuth, async (req, res) => {
  await logOut(req);
  res.clearCookie('sid');
  res.redirect('/login');
});

// ---------- Password reset ----------

router.get('/reset-password', requireGuest, (req, res) => {
  res.render('reset-request', { error: null, values: {} });
});

router.post('/reset-password', requireGuest, async (req, res) => {
  const email = normalizeEmail(req.body.email);

  if (!isValidEmail(email)) {
    return res.status(422).render('reset-request', {
      error: 'Email is not valid',
      values: { email },
    });
  }

  const user = await User.findOne({ where: { email } });

  if (user) {
    const { token, hash } = createToken();

    user.resetTokenHash = hash;
    user.resetTokenExpiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);
    await user.save();

    await mailer.sendResetEmail(email, token);
  }

  res.render('message', {
    title: 'Email sent',
    message:
      'If an account with this email exists, we sent it a link ' +
      'to reset the password. The link is valid for 1 hour.',
  });
});

function findUserByResetToken(token) {
  return User.findOne({
    where: {
      resetTokenHash: hashToken(token),
      resetTokenExpiresAt: { [Op.gt]: new Date() },
    },
  });
}

function renderInvalidResetLink(res) {
  res.status(404).render('message', {
    title: 'Link is not valid',
    message: 'This reset link is invalid or expired. Please ask for a new one.',
  });
}

router.get('/reset-password/:token', requireGuest, async (req, res) => {
  const user = await findUserByResetToken(req.params.token);

  if (!user) {
    return renderInvalidResetLink(res);
  }

  res.render('reset-confirm', { errors: [], token: req.params.token });
});

router.post('/reset-password/:token', requireGuest, async (req, res) => {
  const user = await findUserByResetToken(req.params.token);

  if (!user) {
    return renderInvalidResetLink(res);
  }

  const password = field(req.body.password);
  const confirmation = field(req.body.confirmation);
  const errors = passwordErrors(password);

  if (password !== confirmation) {
    errors.push('Password and confirmation do not match');
  }

  if (errors.length) {
    return res.status(422).render('reset-confirm', {
      errors,
      token: req.params.token,
    });
  }

  user.passwordHash = await bcrypt.hash(password, 10);
  user.resetTokenHash = null;
  user.resetTokenExpiresAt = null;
  await user.save();

  res.render('reset-success');
});

module.exports = router;
