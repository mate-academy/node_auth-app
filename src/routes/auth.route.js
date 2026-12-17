import express from 'express';
import { authController } from '../controllers/auth.controller.js';
import { authMiddleware, guestOnly } from '../middlewares/auth.middleware.js';
import { limitLoginByEmail, rateLimit } from '../middlewares/rateLimit.js';

export const authRouter = express.Router();

authRouter.post('/register', rateLimit(20), guestOnly, authController.register);

authRouter.post(
  '/resend-activation',
  rateLimit(20),
  guestOnly,
  authController.resendActivation,
);
authRouter.post('/activate', rateLimit(60), guestOnly, authController.activate);

authRouter.post(
  '/login',
  rateLimit(100),
  guestOnly,
  limitLoginByEmail,
  authController.login,
);
authRouter.post('/refresh', rateLimit(240), authController.refresh);
authRouter.post('/logout', authMiddleware, authController.logout);

authRouter.post(
  '/forgot-password',
  rateLimit(20),
  guestOnly,
  authController.forgotPassword,
);

authRouter.post(
  '/reset-password',
  rateLimit(30),
  guestOnly,
  authController.resetPassword,
);

authRouter.post(
  '/confirm-email-change',
  rateLimit(60),
  authController.confirmEmailChange,
);
