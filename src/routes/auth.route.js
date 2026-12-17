import express from 'express';
import { authController } from '../controllers/auth.controller.js';
import { limitLoginByEmail, rateLimit } from '../middlewares/rateLimit.js';

export const authRouter = express.Router();

authRouter.post('/register', rateLimit(20), authController.register);

authRouter.post(
  '/resend-activation',
  rateLimit(20),
  authController.resendActivation,
);
authRouter.post('/activate', rateLimit(60), authController.activate);

authRouter.post(
  '/login',
  rateLimit(100),
  limitLoginByEmail,
  authController.login,
);
authRouter.post('/refresh', rateLimit(240), authController.refresh);
authRouter.post('/logout', authController.logout);

authRouter.post(
  '/forgot-password',
  rateLimit(20),
  authController.forgotPassword,
);
authRouter.post('/reset-password', rateLimit(30), authController.resetPassword);

authRouter.post(
  '/confirm-email-change',
  rateLimit(60),
  authController.confirmEmailChange,
);
