import { Router } from 'express';
import { authMiddleware } from '../middlewares/auth.middleware.js';
import { rateLimit } from '../middlewares/rateLimit.js';
import { profileController } from '../controllers/profile.controller.js';

export const profileRouter = Router();

profileRouter.use(authMiddleware);
profileRouter.get('/', profileController.get);
profileRouter.patch('/name', profileController.changeName);

profileRouter.patch(
  '/password',
  rateLimit(30, (req) => req.user.id),
  profileController.changePassword,
);

profileRouter.post(
  '/email',
  rateLimit(20, (req) => req.user.id),
  profileController.changeEmail,
);
