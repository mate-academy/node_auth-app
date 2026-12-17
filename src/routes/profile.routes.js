'use strict';

const express = require('express');
const bcrypt = require('bcryptjs');
const { User } = require('../models/User');
const { requireAuth } = require('../middlewares/auth');
const {
  field,
  passwordErrors,
  normalizeEmail,
  isValidEmail,
} = require('../utils/validation');
const mailer = require('../services/mailer');

const router = express.Router();

router.use(requireAuth);

function renderProfile(res, status, errors) {
  res.status(status).render('profile', { errors });
}

router.get('/', (req, res) => {
  renderProfile(res, 200, {});
});

router.post('/name', async (req, res) => {
  const name = field(req.body.name).trim();

  if (!name) {
    return renderProfile(res, 422, { name: ['Name is required'] });
  }

  req.user.name = name;
  await req.user.save();

  req.session.flash = 'Name updated';
  res.redirect('/profile');
});

router.post('/password', async (req, res) => {
  const oldPassword = field(req.body.oldPassword);
  const newPassword = field(req.body.newPassword);
  const confirmation = field(req.body.confirmation);
  const errors = [];

  if (!(await bcrypt.compare(oldPassword, req.user.passwordHash))) {
    errors.push('Old password is wrong');
  }

  errors.push(...passwordErrors(newPassword, 'New password'));

  if (newPassword !== confirmation) {
    errors.push('New password and confirmation do not match');
  }

  if (errors.length) {
    return renderProfile(res, 422, { password: errors });
  }

  req.user.passwordHash = await bcrypt.hash(newPassword, 10);
  await req.user.save();

  req.session.flash = 'Password changed';
  res.redirect('/profile');
});

router.post('/email', async (req, res) => {
  const password = field(req.body.password);
  const newEmail = normalizeEmail(req.body.newEmail);
  const confirmEmail = normalizeEmail(req.body.confirmEmail);
  const errors = [];

  if (!(await bcrypt.compare(password, req.user.passwordHash))) {
    errors.push('Password is wrong');
  }

  if (!isValidEmail(newEmail)) {
    errors.push('New email is not valid');
  } else if (newEmail !== confirmEmail) {
    errors.push('New email and its confirmation do not match');
  } else if (newEmail === req.user.email) {
    errors.push('This is already your email');
  } else if (await User.findOne({ where: { email: newEmail } })) {
    errors.push('This email is already used by another account');
  }

  if (errors.length) {
    return renderProfile(res, 422, { email: errors });
  }

  const oldEmail = req.user.email;

  req.user.email = newEmail;
  await req.user.save();

  await mailer.sendEmailChangedNotice(oldEmail, newEmail);

  req.session.flash = 'Email changed. We notified your old email address.';
  res.redirect('/profile');
});

module.exports = router;
