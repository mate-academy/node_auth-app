import { profileService } from '../services/profile.service.js';
import { clearRefreshCookie } from '../utils/refreshCookie.js';
import {
  normalizeEmail,
  validateCurrentPassword,
  validateEmail,
  validateFields,
  validateName,
  validatePasswordChange,
} from '../utils/validators.js';

export const profileController = {
  get(req, res) {
    res.json({ user: req.user });
  },

  async changeName(req, res) {
    const { name } = req.body ?? {};

    validateFields({ name: validateName(name) });

    const user = await profileService.changeName(req.user.id, name.trim());

    res.json({ user });
  },

  async changePassword(req, res) {
    const { oldPassword, password, confirmation } = req.body ?? {};

    validateFields({
      oldPassword: validateCurrentPassword(oldPassword),
      ...validatePasswordChange(password, confirmation),
    });

    await profileService.changePassword(req.user.id, oldPassword, password);
    clearRefreshCookie(res);
    res.sendStatus(204);
  },

  async changeEmail(req, res) {
    const email = normalizeEmail(req.body?.email);
    const password = req.body?.password;

    validateFields({
      email: validateEmail(email),
      password: validateCurrentPassword(password),
    });

    await profileService.changeEmail(req.user.id, email, password);
    res.json({ message: 'Confirmation email sent' });
  },
};
