'use strict';

const { User } = require('../models/User');

async function loadUser(req, res, next) {
  res.locals.currentUser = null;

  if (req.session.userId) {
    const user = await User.findByPk(req.session.userId);

    if (user) {
      req.user = user;
      res.locals.currentUser = user;
    } else {
      delete req.session.userId;
    }
  }

  next();
}

function requireAuth(req, res, next) {
  if (!req.user) {
    return res.redirect('/login');
  }

  next();
}

function requireGuest(req, res, next) {
  if (req.user) {
    return res.redirect('/profile');
  }

  next();
}

module.exports = { loadUser, requireAuth, requireGuest };
