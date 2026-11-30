'use strict';

const {
  sendActivationEmail,
  sendPasswordResetEmail,
} = require('../services/emailService');
const bcrypt = require('bcrypt');
const nodeCrypto = require('crypto');
const { User } = require('../models/User');

// Общие правила пароля
const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

// REGISTER
async function register(req, res) {
  try {
    const { name, password } = req.body;
    const email = req.body.email?.trim().toLowerCase();

    if (!name || !email || !password) {
      return res.status(400).json({
        message: 'All fields are required',
      });
    }

    if (!passwordRegex.test(password)) {
      return res.status(400).json({
        message:
          'Password must contain at least 8 characters, ' +
          'one uppercase letter, one lowercase letter, ' +
          'one number and one special character',
      });
    }

    const existingUser = await User.findOne({
      where: { email },
    });

    if (existingUser) {
      return res.status(409).json({
        message: 'Email is already registered',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const activationToken = nodeCrypto.randomBytes(32).toString('hex');

    const hashedToken = nodeCrypto
      .createHash('sha256')
      .update(activationToken)
      .digest('hex');

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      isActive: false,
      activationToken: hashedToken,
      activationTokenExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    await sendActivationEmail(email, activationToken);

    return res.status(201).json({
      message: 'Registration successful. Please activate your account.',
      userId: user.id,
    });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(error);

    return res.status(500).json({
      message: 'Internal server error',
    });
  }
}

// ACTIVATE ACCOUNT
async function activate(req, res) {
  try {
    const { token } = req.params;

    const hashedToken = nodeCrypto
      .createHash('sha256')
      .update(token)
      .digest('hex');

    const user = await User.findOne({
      where: {
        activationToken: hashedToken,
      },
    });

    if (!user) {
      return res.status(400).json({
        message: 'Invalid activation token',
      });
    }

    if (
      !user.activationTokenExpires ||
      user.activationTokenExpires < new Date()
    ) {
      return res.status(400).json({
        message: 'Activation token has expired',
      });
    }

    user.isActive = true;
    user.activationToken = null;
    user.activationTokenExpires = null;

    await user.save();

    req.session.regenerate((error) => {
      if (error) {
        return res.status(500).json({
          message: 'Unable to create session',
        });
      }

      req.session.userId = user.id;

      req.session.save((saveError) => {
        if (saveError) {
          return res.status(500).json({
            message: 'Unable to save session',
          });
        }

        return res.redirect('/profile');
      });
    });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(error);

    return res.status(500).json({
      message: 'Internal server error',
    });
  }
}

// REQUEST PASSWORD RESET
async function requestPasswordReset(req, res) {
  try {
    const email = req.body.email?.trim().toLowerCase();

    if (!email) {
      return res.status(400).json({
        message: 'Email is required',
      });
    }

    const user = await User.findOne({
      where: { email },
    });

    // Не сообщаем, существует ли пользователь с таким email
    if (user) {
      const resetToken = nodeCrypto.randomBytes(32).toString('hex');

      const hashedToken = nodeCrypto
        .createHash('sha256')
        .update(resetToken)
        .digest('hex');

      user.resetPasswordToken = hashedToken;
      user.resetPasswordTokenExpires = new Date(Date.now() + 60 * 60 * 1000);

      await user.save();

      await sendPasswordResetEmail(email, resetToken);
    }

    return res.send(`
      <h1>Password reset</h1>
      <p>If an account with this email exists, a password reset link has been sent.</p>
      <p><a href="/login">Back to Login</a></p>
    `);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(error);

    return res.status(500).send('Unable to process password reset request');
  }
}

// RESET PASSWORD
async function resetPassword(req, res) {
  try {
    const { token } = req.params;
    const { password, confirmation } = req.body;

    if (!password || !confirmation) {
      return res.status(400).send('Password and confirmation are required');
    }

    if (password !== confirmation) {
      return res.status(400).send('Passwords do not match');
    }

    if (!passwordRegex.test(password)) {
      return res
        .status(400)
        .send(
          'Password must contain at least 8 characters, ' +
            'one uppercase letter, one lowercase letter, ' +
            'one number and one special character',
        );
    }

    const hashedToken = nodeCrypto
      .createHash('sha256')
      .update(token)
      .digest('hex');

    const user = await User.findOne({
      where: {
        resetPasswordToken: hashedToken,
      },
    });

    if (!user) {
      return res.status(400).send('Invalid or expired password reset link');
    }

    if (
      !user.resetPasswordTokenExpires ||
      user.resetPasswordTokenExpires < new Date()
    ) {
      return res.status(400).send('Invalid or expired password reset link');
    }

    user.password = await bcrypt.hash(password, 10);
    user.resetPasswordToken = null;
    user.resetPasswordTokenExpires = null;

    await user.save();

    return res.send(`
      <h1>Password changed successfully!</h1>
      <p>Your password has been updated.</p>
      <p><a href="/login">Login</a></p>
    `);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(error);

    return res.status(500).send('Unable to reset password');
  }
}

// LOGIN
async function login(req, res) {
  try {
    const { password } = req.body;
    const email = req.body.email?.trim().toLowerCase();

    if (!email || !password) {
      return res.status(400).json({
        message: 'Email and password are required',
      });
    }

    const user = await User.findOne({
      where: { email },
    });

    if (!user) {
      return res.status(401).json({
        message: 'Invalid email or password',
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        message: 'Invalid email or password',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        message: 'Please activate your email before logging in',
      });
    }

    req.session.regenerate((error) => {
      if (error) {
        return res.status(500).json({
          message: 'Unable to create session',
        });
      }

      req.session.userId = user.id;

      req.session.save((saveError) => {
        if (saveError) {
          return res.status(500).json({
            message: 'Unable to save session',
          });
        }

        return res.redirect('/profile');
      });
    });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(error);

    return res.status(500).json({
      message: 'Internal server error',
    });
  }
}

// LOGOUT
function logout(req, res) {
  req.session.destroy((error) => {
    if (error) {
      return res.status(500).json({
        message: 'Unable to logout',
      });
    }

    res.clearCookie('connect.sid');

    return res.redirect('/login');
  });
}

module.exports = {
  register,
  activate,
  requestPasswordReset,
  resetPassword,
  login,
  logout,
};
