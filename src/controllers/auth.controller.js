'use strict';

const userService = require('../services/user.service');
const sessionService = require('../services/session.service');
const { clearAuthCookies } = require('../utils/authCookies');
const {
  getString,
  normalizeEmail,
  validateName,
  validateEmail,
  validatePassword,
  hasErrors,
} = require('../utils/validation');

const INVALID_LINK = {
  title: 'Link is not valid',
  text: 'This link is invalid, expired or has already been used.',
  link: { href: '/', label: 'Go to the main page' },
};

const renderInvalidLink = (res) => {
  res.status(404).render('message', INVALID_LINK);
};

const goHome = (req, res) => {
  res.redirect(req.user ? '/profile' : '/login');
};

const showRegister = (req, res) => {
  res.render('register', { title: 'Sign up', values: {}, errors: {} });
};

const register = async (req, res) => {
  const name = getString(req.body.name).trim();
  const email = normalizeEmail(req.body.email);
  const password = getString(req.body.password);

  const errors = {
    name: validateName(name),
    email: validateEmail(email),
    password: validatePassword(password),
  };

  if (!errors.email && (await userService.getByEmail(email))) {
    errors.email = 'This email is already registered';
  }

  if (hasErrors(errors)) {
    res.status(400).render('register', {
      title: 'Sign up',
      values: { name, email },
      errors,
    });

    return;
  }

  await userService.register({ name, email, password });

  res.status(201).render('message', {
    title: 'Check your email',
    text: `We sent an activation link to ${email}. Open it to finish the sign up.`,
  });
};

const activate = async (req, res) => {
  const user = await userService.activate(req.params.token);

  if (!user) {
    renderInvalidLink(res);

    return;
  }

  await sessionService.create(res, user);
  res.redirect('/profile');
};

const showLogin = (req, res) => {
  res.render('login', { title: 'Log in', values: {}, error: null });
};

const login = async (req, res) => {
  const email = normalizeEmail(req.body.email);
  const password = getString(req.body.password);
  const user = email ? await userService.getByEmail(email) : null;
  const isValid =
    user !== null &&
    password !== '' &&
    (await userService.checkPassword(user, password));

  const renderError = (status, error) => {
    res.status(status).render('login', {
      title: 'Log in',
      values: { email },
      error,
    });
  };

  if (!isValid) {
    renderError(401, 'Wrong email or password');

    return;
  }

  if (!userService.isActive(user)) {
    renderError(
      403,
      'Your account is not active yet. ' +
        'Please activate it with the link we sent to your email.',
    );

    return;
  }

  await sessionService.create(res, user);
  res.redirect('/profile');
};

const logout = async (req, res) => {
  const { refreshToken } = req.cookies;

  if (refreshToken) {
    await sessionService.remove(refreshToken);
  }

  clearAuthCookies(res);
  res.redirect('/login');
};

const showResetRequest = (req, res) => {
  res.render('password-reset', {
    title: 'Password reset',
    values: {},
    error: null,
  });
};

const requestReset = async (req, res) => {
  const email = normalizeEmail(req.body.email);
  const error = validateEmail(email);

  if (error) {
    res.status(400).render('password-reset', {
      title: 'Password reset',
      values: { email },
      error,
    });

    return;
  }

  const user = await userService.getByEmail(email);

  if (user) {
    await userService.requestPasswordReset(user);
  }

  res.render('message', {
    title: 'Check your email',
    text: `If an account with ${email} exists, we sent a password reset link to it.`,
  });
};

const showResetForm = async (req, res) => {
  const user = await userService.getByResetToken(req.params.token);

  if (!user) {
    renderInvalidLink(res);

    return;
  }

  res.render('reset-password', { title: 'New password', errors: {} });
};

const resetPassword = async (req, res) => {
  const user = await userService.getByResetToken(req.params.token);

  if (!user) {
    renderInvalidLink(res);

    return;
  }

  const password = getString(req.body.password);
  const confirmation = getString(req.body.confirmation);

  const errors = {
    password: validatePassword(password),
    confirmation: password === confirmation ? null : 'Passwords do not match',
  };

  if (hasErrors(errors)) {
    res.status(400).render('reset-password', {
      title: 'New password',
      errors,
    });

    return;
  }

  await userService.resetPassword(user, password);
  await sessionService.removeAll(user.id);

  res.render('message', {
    title: 'Password changed',
    text: 'Your password was changed. You can log in with the new one now.',
    link: { href: '/login', label: 'Log in' },
  });
};

const confirmEmail = async (req, res) => {
  const user = await userService.getByEmailChangeToken(req.params.token);

  if (!user) {
    renderInvalidLink(res);

    return;
  }

  if (await userService.getByEmail(user.pendingEmail)) {
    await userService.cancelEmailChange(user);

    res.status(409).render('message', {
      title: 'Email is taken',
      text:
        'Your email was not changed: ' +
        'the new one is already used by another account.',
      link: { href: '/', label: 'Go to the main page' },
    });

    return;
  }

  await userService.confirmEmailChange(user);

  res.render('message', {
    title: 'Email changed',
    text: `Your email is ${user.email} now.`,
    link: req.user
      ? { href: '/profile', label: 'Go to profile' }
      : { href: '/login', label: 'Log in' },
  });
};

module.exports = {
  goHome,
  showRegister,
  register,
  activate,
  showLogin,
  login,
  logout,
  showResetRequest,
  requestReset,
  showResetForm,
  resetPassword,
  confirmEmail,
};
