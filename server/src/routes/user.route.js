import express from 'express';
import { catchError } from '../middlewares/catchError.js';
import { userController } from '../controllers/user.controller.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { authController } from '../controllers/auth.controller.js';

export const userRouter = new express.Router();

userRouter.get('/', authMiddleware, catchError(userController.getAllActivated));

userRouter.patch(
  '/profile/name',
  authMiddleware,
  catchError(authController.changeName),
);

userRouter.patch(
  '/profile/password',
  authMiddleware,
  catchError(authController.changePassword),
);

userRouter.patch(
  '/profile/email',
  authMiddleware,
  catchError(authController.changeEmail),
);
