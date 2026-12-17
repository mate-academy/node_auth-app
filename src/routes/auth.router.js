'use strict';

const express = require('express');
const authController = require('../controllers/auth.controller');
const { requireAuth, requireGuest } = require('../middlewares/auth.middleware');
const { catchError } = require('../utils/catchError');

const authRouter = express.Router();

authRouter.get('/', authController.goHome);

authRouter.get('/register', requireGuest, authController.showRegister);
authRouter.post('/register', requireGuest, catchError(authController.register));

authRouter.get(
  '/activate/:token',
  requireGuest,
  catchError(authController.activate),
);

authRouter.get('/login', requireGuest, authController.showLogin);
authRouter.post('/login', requireGuest, catchError(authController.login));

authRouter.post('/logout', requireAuth, catchError(authController.logout));

authRouter.get(
  '/password-reset',
  requireGuest,
  authController.showResetRequest,
);

authRouter.post(
  '/password-reset',
  requireGuest,
  catchError(authController.requestReset),
);

authRouter.get(
  '/password-reset/:token',
  requireGuest,
  catchError(authController.showResetForm),
);

authRouter.post(
  '/password-reset/:token',
  requireGuest,
  catchError(authController.resetPassword),
);

authRouter.get(
  '/confirm-email/:token',
  catchError(authController.confirmEmail),
);

module.exports = {
  authRouter,
};
