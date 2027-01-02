import { userService } from '../services/user.service.js';
import { jwtService } from '../services/jwt.service.js';
import { ApiError } from '../exeptions/api.error.js';
import bcrypt from 'bcrypt';
import { tokenService } from '../services/token.service.js';
import { User } from '../models/User.js';
import { v4 as uuidv4 } from 'uuid';
import { emailService } from '../services/email.service.js';

function validateName(value) {
  if (!value || !value.trim()) {
    return 'Name is required';
  }
}

function validateEmail(value) {
  if (!value) {
    return 'Email is required';
  }

  const emailPattern = /^[\w.+-]+@([\w-]+\.){1,3}[\w-]{2,}$/;

  if (!emailPattern.test(value)) {
    return 'Email is not valid';
  }
}

function validatePassword(value) {
  if (!value) {
    return 'Password is required';
  }

  if (value.length < 6) {
    return 'At least 6 characters';
  }
}

const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    const errors = {
      name: validateName(name),
      email: validateEmail(email),
      password: validatePassword(password),
    };

    if (errors.name || errors.email || errors.password) {
      throw ApiError.badRequest('Bad request', errors);
    }

    const hashedPass = await bcrypt.hash(password, 10);

    await userService.register(name.trim(), email, hashedPass);

    res.send({ message: 'OK' });
  } catch (error) {
    next(error);
  }
};

const activate = async (req, res) => {
  const { activationToken } = req.params;

  const user = await User.findOne({ where: { activationToken } });

  if (!user) {
    throw ApiError.notFound('Wrong activation link');
  }

  if (user.newEmail) {
    user.email = user.newEmail;
    user.newEmail = null;
  }

  user.activationToken = null;
  await user.save();
  await generateTokens(res, user);
};

const login = async (req, res) => {
  const { email, password } = req.body;

  const user = await userService.findByEmail(email);

  if (!user) {
    throw ApiError.badRequest('No such user');
  }

  if (user.activationToken) {
    throw ApiError.badRequest('Please activate your email first', {
      email: 'Please activate your email first',
    });
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);

  if (!isPasswordValid) {
    throw ApiError.badRequest('Wrong password');
  }

  await generateTokens(res, user);
};

const refresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.cookies;

    if (!refreshToken) {
      throw ApiError.unauthorized();
    }

    const userData = await jwtService.verifyRefresh(refreshToken);
    const token = await tokenService.getByToken(refreshToken);

    if (!userData || !token) {
      throw ApiError.unauthorized();
    }

    const user = await userService.findByEmail(userData.email);

    await generateTokens(res, user);
  } catch (error) {
    next(error);
  }
};

export async function generateTokens(res, user) {
  const normalizedUser = userService.normalize(user);

  const accessToken = jwtService.sign(normalizedUser);
  const refreshAccessToken = jwtService.signRefresh(normalizedUser);
  const isProdunction = process.env.NODE_ENV === 'production';

  await tokenService.save(normalizedUser.id, refreshAccessToken);

  res.cookie('refreshToken', refreshAccessToken, {
    maxAge: 30 * 24 * 60 * 60 * 1000,
    httpOnly: true,
    sameSite: isProdunction ? 'none' : 'lax',
    secure: isProdunction,
  });

  res.send({
    user: normalizedUser,
    accessToken,
  });
}

const logout = async (req, res) => {
  const { refreshToken } = req.cookies;

  const userData = await jwtService.verifyRefresh(refreshToken);

  if (!userData || !refreshToken) {
    throw ApiError.unauthorized();
  }

  await tokenService.remove(userData.id);

  res.sendStatus(204);
};

const forgotPassword = async (req, res) => {
  const { email } = req.body;
  const emailError = validateEmail(email);

  if (emailError) {
    throw ApiError.badRequest('Bad request', { email: emailError });
  }

  const user = await userService.findByEmail(email);

  if (!user) {
    throw ApiError.badRequest('No user with this email', {
      email: 'No user with this email',
    });
  }

  const resetToken = uuidv4();

  user.resetToken = resetToken;

  await user.save();

  await emailService.sendResetPasswordEmail(email, resetToken);

  res.send({ message: 'OK' });
};

const resetPassword = async (req, res) => {
  const { resetToken } = req.params;
  const { password, confirmation } = req.body;

  const passwordError = validatePassword(password);

  if (passwordError) {
    throw ApiError.badRequest('Bad request', { password: passwordError });
  }

  if (password !== confirmation) {
    throw ApiError.badRequest('Passwords do not match', {
      confirmation: 'Passwords do not match',
    });
  }

  const user = await User.findOne({
    where: {
      resetToken,
    },
  });

  if (!user) {
    throw ApiError.notFound('Invalid or expired reset link');
  }

  user.password = await bcrypt.hash(password, 10);
  user.resetToken = null;

  await user.save();

  res.send({ message: 'Password updated' });
};

const changeName = async (req, res) => {
  const { name } = req.body;

  if (!name || !name.trim()) {
    throw ApiError.badRequest('Bad request', {
      name: 'Name is required',
    });
  }

  const user = await userService.findByEmail(req.user.email);

  user.name = name.trim();

  await user.save();

  res.send(userService.normalize(user));
};

const changePassword = async (req, res) => {
  const { oldPassword, newPassword, confirmation } = req.body;

  if (!oldPassword) {
    throw ApiError.badRequest('Bad request', {
      oldPassword: 'Old password is required',
    });
  }

  const passwordError = validatePassword(newPassword);

  if (passwordError) {
    throw ApiError.badRequest('Bad request', {
      newPassword: passwordError,
    });
  }

  if (newPassword !== confirmation) {
    throw ApiError.badRequest('Bad request', {
      confirmation: 'Passwords do not match',
    });
  }

  const user = await userService.findByEmail(req.user.email);

  if (!user) {
    throw ApiError.unauthorized();
  }

  const isPasswordValid = await bcrypt.compare(oldPassword, user.password);

  if (!isPasswordValid) {
    throw ApiError.badRequest('Bad request', {
      oldPassword: 'Wrong current password',
    });
  }

  user.password = await bcrypt.hash(newPassword, 10);
  await user.save();

  res.send({ message: 'Password updated' });
};

const changeEmail = async (req, res) => {
  const { password, newEmail, confirmNewEmail } = req.body;
  const emailError = validateEmail(newEmail);

  if (emailError) {
    throw ApiError.badRequest('Bad request', {
      newEmail: emailError,
    });
  }

  if (newEmail !== confirmNewEmail) {
    throw ApiError.badRequest('Bad request', {
      confirmNewEmail: 'Emails do not match',
    });
  }

  if (!password) {
    throw ApiError.badRequest('Bad request', {
      password: 'Password is required',
    });
  }

  const user = await userService.findByEmail(req.user.email);
  const isPasswordValid = await bcrypt.compare(password, user.password);

  if (!isPasswordValid) {
    throw ApiError.badRequest('Bad request', {
      password: 'Wrong password',
    });
  }

  if (user.email === newEmail) {
    throw ApiError.badRequest('Bad request', {
      newEmail: 'This is already your current email',
    });
  }

  const existingUser = await userService.findByEmail(newEmail);

  if (existingUser) {
    throw ApiError.badRequest('Bad request', {
      newEmail: 'This email is already taken',
    });
  }

  const oldEmail = user.email;
  const activationToken = uuidv4();

  user.newEmail = newEmail;
  user.activationToken = activationToken;
  await user.save();

  await emailService.sendEmailChangedNotification(oldEmail, newEmail);
  await emailService.sendEmailChangeConfirmation(newEmail, activationToken);

  res.send({ message: 'Confirmation email sent' });
};

export const authController = {
  register,
  activate,
  login,
  refresh,
  logout,
  forgotPassword,
  resetPassword,
  changeName,
  changePassword,
  changeEmail,
};
