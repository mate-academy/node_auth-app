import { ApiError } from '../exceptions/api.error.js';
import { authService } from '../services/auth.service.js';
import { userService } from '../services/user.service.js';
import bcrypt from 'bcrypt';

export const usersController = {
  getUserProfile: async (req, res) => {
    const { userId } = req.user;

    const userData = await userService.getUserData(userId);

    if (!userData) {
      throw ApiError.notFound({ message: 'User not found.' });
    }

    res.status(200).send(userService.normalize(userData));
  },

  changeUserName: async (req, res) => {
    const { userId } = req.user;
    const { newUserName } = req.body;

    const errors = {
      name: authService.validateName(newUserName),
    };

    if (Object.values(errors).some((error) => error)) {
      throw ApiError.unprocessableEntity({
        message: 'Validation error.',
        errors,
      });
    }

    const updatedUser = await userService.updateUserName(userId, newUserName);

    res.status(200).send(userService.normalize(updatedUser));
  },

  changeUserPassword: async (req, res) => {
    const { userId } = req.user;
    const { oldPassword, newPassword, newPasswordConfirmation } = req.body;

    if (newPassword !== newPasswordConfirmation) {
      throw ApiError.unprocessableEntity({
        message: 'Validation error.',
        errors: { password: 'New passwords must match.' },
      });
    }

    const errors = {
      password: authService.validatePassword(newPassword),
    };

    if (Object.values(errors).some((error) => error)) {
      throw ApiError.unprocessableEntity({
        message: 'Validation error.',
        errors,
      });
    }

    const user = await userService.getUserData(userId);

    if (!(await bcrypt.compare(oldPassword, user.password))) {
      throw ApiError.unprocessableEntity({
        message: 'Validation error.',
        errors: { password: 'Old passwords must match.' },
      });
    }

    const newPasswordHash = await bcrypt.hash(newPassword, 10);

    const updatedUser = await userService.updateUserPassword(
      userId,
      newPasswordHash,
    );

    res.status(200).send(userService.normalize(updatedUser));
  },

  changeUserEmail: async (req, res) => {
    const { userId } = req.user;
    const { password, pendingEmail } = req.body;

    const errors = {
      email: authService.validateEmail(pendingEmail),
    };

    if (Object.values(errors).some((error) => error)) {
      throw ApiError.unprocessableEntity({
        message: 'Validation error.',
        errors,
      });
    }

    const user = await userService.getUserData(userId);

    if (!(await bcrypt.compare(password, user.password))) {
      throw ApiError.unprocessableEntity({
        message: 'Validation error.',
        errors: { password: 'Wrong password.' },
      });
    }

    await userService.setPendingEmail(userId, pendingEmail);

    res.sendStatus(204);
  },
};
