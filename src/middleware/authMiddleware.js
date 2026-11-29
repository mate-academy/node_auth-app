'use strict';

function authRequired(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({
      message: 'Authentication required',
    });
  }

  next();
}

function guestOnly(req, res, next) {
  if (req.session.userId) {
    return res.status(403).json({
      message: 'You are already authenticated',
    });
  }

  next();
}

module.exports = {
  authRequired,
  guestOnly,
};
