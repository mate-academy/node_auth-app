import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import { Op } from 'sequelize';
import { User } from '../models/user.js';
import {
  sendActivationMail,
  sendEmailChangeMail,
  sendEmailChangedNotice,
  sendResetMail,
} from '../utils/mailer.js';
import {
  PASSWORD_RULES,
  validateEmail,
  validateName,
  validatePassword,
} from '../utils/validators.js';

export const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    const errors = {
      name: validateName(name),
      email: validateEmail(email),
      password: validatePassword(password),
    };

    if (errors.name || errors.email || errors.password) {
      return res.status(400).json({ errors, passwordRules: PASSWORD_RULES });
    }

    const existing = await User.findOne({ where: { email } });

    if (existing) {
      return res.status(409).json({ message: 'Email is already registered' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const activationToken = randomUUID();

    await User.create({
      name,
      email,
      password: hashedPassword,
      activationToken,
    });

    await sendActivationMail(email, activationToken);

    res.status(201).json({ message: 'Check your email to activate account' });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const activate = async (req, res) => {
  try {
    const { token } = req.params;

    const user = await User.findOne({ where: { activationToken: token } });

    if (!user) {
      return res.status(404).json({ message: 'Invalid activation link' });
    }

    user.isActivated = true;
    user.activationToken = null;
    await user.save();

    const accessToken = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '1d' },
    );

    res.cookie('accessToken', accessToken, {
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000,
    });

    res.redirect('/profile');
  } catch (error) {
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ where: { email } });

    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isValid = await bcrypt.compare(password, user.password);

    if (!isValid) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (!user.isActivated) {
      return res
        .status(403)
        .json({ message: 'Please activate your email first' });
    }

    const accessToken = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '1d' },
    );

    res.cookie('accessToken', accessToken, {
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000,
    });

    res.redirect('/profile');
  } catch (error) {
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const logout = async (req, res) => {
  res.clearCookie('accessToken');
  res.redirect('/login');
};

export const requestReset = async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();

    const error = validateEmail(email);

    if (error) {
      return res.status(400).json({ message: error });
    }

    const user = await User.findOne({ where: { email } });

    if (user) {
      user.resetToken = randomUUID();
      user.resetTokenExpires = new Date(Date.now() + 60 * 60 * 1000);
      await user.save();

      await sendResetMail(email, user.resetToken);
    }

    res.json({ message: 'If this email exists, a reset link was sent' });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password, confirmation } = req.body;

    const error = validatePassword(password);

    if (error) {
      return res
        .status(400)
        .json({ message: error, passwordRules: PASSWORD_RULES });
    }

    if (password !== confirmation) {
      return res.status(400).json({ message: 'Passwords do not match' });
    }

    const user = await User.findOne({
      where: {
        resetToken: token,
        resetTokenExpires: { [Op.gt]: new Date() },
      },
    });

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired link' });
    }

    user.password = await bcrypt.hash(password, 10);
    user.resetToken = null;
    user.resetTokenExpires = null;
    await user.save();

    res.json({ message: 'Password changed', loginLink: '/login' });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const getProfile = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: ['id', 'name', 'email'],
    });

    res.json(user);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const updateName = async (req, res) => {
  try {
    const name = req.body.name?.trim();

    const error = validateName(name);

    if (error) {
      return res.status(400).json({ message: error });
    }

    const user = await User.findByPk(req.user.id);

    user.name = name;
    await user.save();

    res.json({ message: 'Name updated', name });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const changePassword = async (req, res) => {
  try {
    const { oldPassword, newPassword, confirmation } = req.body;
    const user = await User.findByPk(req.user.id);

    const isValid = await bcrypt.compare(oldPassword || '', user.password);

    if (!isValid) {
      return res.status(401).json({ message: 'Old password is incorrect' });
    }

    const error = validatePassword(newPassword);

    if (error) {
      return res
        .status(400)
        .json({ message: error, passwordRules: PASSWORD_RULES });
    }

    if (newPassword !== confirmation) {
      return res.status(400).json({ message: 'Passwords do not match' });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.json({ message: 'Password changed' });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const requestEmailChange = async (req, res) => {
  try {
    const { password } = req.body;
    const newEmail = req.body.newEmail?.trim().toLowerCase();

    const error = validateEmail(newEmail);

    if (error) {
      return res.status(400).json({ message: error });
    }

    const user = await User.findByPk(req.user.id);

    const isValid = await bcrypt.compare(password || '', user.password);

    if (!isValid) {
      return res.status(401).json({ message: 'Password is incorrect' });
    }

    const existing = await User.findOne({ where: { email: newEmail } });

    if (existing) {
      return res.status(409).json({ message: 'Email is already registered' });
    }

    user.newEmail = newEmail;
    user.emailChangeToken = randomUUID();
    await user.save();

    await sendEmailChangeMail(newEmail, user.emailChangeToken);

    res.json({ message: 'Check your new email to confirm the change' });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const confirmEmailChange = async (req, res) => {
  try {
    const { token } = req.params;

    const user = await User.findOne({
      where: { id: req.user.id, emailChangeToken: token },
    });

    if (!user) {
      return res.status(400).json({ message: 'Invalid confirmation link' });
    }

    const oldEmail = user.email;

    user.email = user.newEmail;
    user.newEmail = null;
    user.emailChangeToken = null;
    await user.save();

    await sendEmailChangedNotice(oldEmail, user.email);

    res.json({ message: 'Email changed' });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(error);
    res.status(500).json({ message: 'Internal server error' });
  }
};
