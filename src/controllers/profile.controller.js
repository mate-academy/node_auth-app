'use strict';

const userService = require('../services/user.service');
const sessionService = require('../services/session.service');
const {
  getString,
  normalizeEmail,
  validateName,
  validateEmail,
  validatePassword,
  hasErrors,
} = require('../utils/validation');

const SUCCESS_MESSAGES = new Map([
  ['name', 'Your name was updated.'],
  ['password', 'Your password was changed.'],
  [
    'email',
    'We sent a confirmation link to your new email. ' +
      'The email will change after you open it.',
  ],
]);

const renderProfile = (res, { status = 200, ...data } = {}) => {
  res.status(status).render('profile', {
    title: 'Profile',
    success: null,
    values: {},
    errors: {},
    ...data,
  });
};

const show = (req, res) => {
  renderProfile(res, {
    success: SUCCESS_MESSAGES.get(req.query.success) || null,
  });
};

const updateName = async (req, res) => {
  const name = getString(req.body.name).trim();
  const error = validateName(name);

  if (error) {
    renderProfile(res, {
      status: 400,
      values: { name },
      errors: { name: error },
    });

    return;
  }

  await userService.updateName(req.user, name);
  res.redirect('/profile?success=name');
};

const updatePassword = async (req, res) => {
  const oldPassword = getString(req.body.oldPassword);
  const newPassword = getString(req.body.newPassword);
  const confirmation = getString(req.body.confirmation);

  const errors = {
    oldPassword:
      oldPassword && (await userService.checkPassword(req.user, oldPassword))
        ? null
        : 'Old password is wrong',
    newPassword: validatePassword(newPassword),
    confirmation:
      newPassword === confirmation ? null : 'Passwords do not match',
  };

  if (hasErrors(errors)) {
    renderProfile(res, { status: 400, errors });

    return;
  }

  await userService.setPassword(req.user, newPassword);
  await sessionService.removeAll(req.user.id);
  await sessionService.create(res, req.user);

  res.redirect('/profile?success=password');
};

const updateEmail = async (req, res) => {
  const password = getString(req.body.password);
  const email = normalizeEmail(req.body.email);
  const confirmation = normalizeEmail(req.body.emailConfirmation);

  const errors = {
    password:
      password && (await userService.checkPassword(req.user, password))
        ? null
        : 'Password is wrong',
    email: validateEmail(email),
    emailConfirmation: email === confirmation ? null : 'Emails do not match',
  };

  if (!errors.email && email === req.user.email) {
    errors.email = 'This is your current email';
  }

  if (!errors.email && (await userService.getByEmail(email))) {
    errors.email = 'This email is already registered';
  }

  if (hasErrors(errors)) {
    renderProfile(res, {
      status: 400,
      values: { email, emailConfirmation: confirmation },
      errors,
    });

    return;
  }

  await userService.requestEmailChange(req.user, email);
  res.redirect('/profile?success=email');
};

module.exports = {
  show,
  updateName,
  updatePassword,
  updateEmail,
};
