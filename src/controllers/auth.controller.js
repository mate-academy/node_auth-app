import { ApiError } from '../exceptions/api.error.js';
import { authService } from '../services/auth.service.js';
import { tokenService } from '../services/token.service.js';
import {
  clearRefreshCookie,
  setRefreshCookie,
} from '../utils/refreshCookie.js';
import {
  normalizeEmail,
  validateCurrentPassword,
  validateEmail,
  validateFields,
  validateLinkToken,
  validateName,
  validatePassword,
  validatePasswordChange,
} from '../utils/validators.js';

function sendSession(res, { user, accessToken, refreshToken, expiresAt }) {
  setRefreshCookie(res, refreshToken, expiresAt);
  res.json({ user, accessToken });
}

function readEmail(req) {
  const email = normalizeEmail(req.body?.email);

  validateFields({ email: validateEmail(email) });

  return email;
}

export const authController = {
  async register(req, res) {
    const { name, password } = req.body ?? {};
    const email = normalizeEmail(req.body?.email);

    validateFields({
      name: validateName(name),
      email: validateEmail(email),
      password: validatePassword(password),
    });

    await authService.register({ name: name.trim(), email, password });

    res
      .status(201)
      .json({ message: 'Check your email to activate your account' });
  },

  async resendActivation(req, res) {
    await authService.resendActivation(readEmail(req));

    res.json({
      message: 'If activation is pending, an activation link will be sent',
    });
  },

  async activate(req, res) {
    sendSession(
      res,
      await authService.activate(validateLinkToken(req.body?.token)),
    );
  },

  async login(req, res) {
    const email = normalizeEmail(req.body?.email);
    const password = req.body?.password;

    validateFields({
      email: validateEmail(email),
      password: validateCurrentPassword(password),
    });

    sendSession(res, await authService.login({ email, password }));
  },

  async refresh(req, res) {
    const token = req.cookies.refreshToken;

    if (typeof token !== 'string' || !token) {
      throw ApiError.unauthorized();
    }

    sendSession(res, await tokenService.refresh(token));
  },

  async logout(req, res) {
    const token = req.cookies.refreshToken;

    if (typeof token === 'string' && token) {
      await tokenService.logout(token);
    }

    clearRefreshCookie(res);
    res.sendStatus(204);
  },

  async forgotPassword(req, res) {
    await authService.forgotPassword(readEmail(req));

    res.json({
      message:
        'If the account can be reset, a password reset email will be sent',
    });
  },

  async resetPassword(req, res) {
    const { token, password, confirmation } = req.body ?? {};

    validateFields(validatePasswordChange(password, confirmation));

    await authService.resetPassword(validateLinkToken(token), password);
    res.json({ message: 'Password has been reset successfully' });
  },

  async confirmEmailChange(req, res) {
    await authService.confirmEmailChange(validateLinkToken(req.body?.token));
    res.json({ message: 'Email successfully changed' });
  },
};
