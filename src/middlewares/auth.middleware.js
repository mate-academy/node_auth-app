'use strict';

const jwtService = require('../services/jwt.service');
const sessionService = require('../services/session.service');
const userService = require('../services/user.service');
const { clearAuthCookies } = require('../utils/authCookies');

const loadUser = async (req, res, next) => {
  const { accessToken, refreshToken } = req.cookies;
  const payload = accessToken ? jwtService.verifyAccess(accessToken) : null;
  let user = payload ? await userService.getById(payload.id) : null;

  if (!user && refreshToken) {
    user = await sessionService.refresh(res, refreshToken);
  }

  if (!user && (accessToken || refreshToken)) {
    clearAuthCookies(res);
  }

  req.user = user;
  res.locals.user = user;
  next();
};

const requireAuth = (req, res, next) => {
  if (!req.user) {
    res.redirect('/login');

    return;
  }

  next();
};

const requireGuest = (req, res, next) => {
  if (req.user) {
    res.redirect('/profile');

    return;
  }

  next();
};

module.exports = {
  loadUser,
  requireAuth,
  requireGuest,
};
