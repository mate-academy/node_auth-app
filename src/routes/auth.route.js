import express from 'express';
import {
  register,
  activate,
  login,
  logout,
  requestReset,
  resetPassword,
  getProfile,
  updateName,
  changePassword,
  requestEmailChange,
  confirmEmailChange,
} from '../controllers/auth.controller.js';
import { guestOnly, authOnly } from '../middlewares/auth.middleware.js';

export const authRouter = express.Router();

authRouter.post('/registration', guestOnly, register);
authRouter.get('/activate/:token', guestOnly, activate);
authRouter.post('/login', guestOnly, login);
authRouter.post('/logout', authOnly, logout);
authRouter.post('/reset-password', guestOnly, requestReset);
authRouter.post('/reset-password/:token', guestOnly, resetPassword);

authRouter.get('/profile', authOnly, getProfile);
authRouter.patch('/profile/name', authOnly, updateName);
authRouter.patch('/profile/password', authOnly, changePassword);
authRouter.post('/profile/email', authOnly, requestEmailChange);
authRouter.get('/confirm-email/:token', authOnly, confirmEmailChange);
