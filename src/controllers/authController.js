'use strict';

const { sendActivationEmail } = require('../services/emailService');
const bcrypt = require('bcrypt');
const nodeCrypto = require('crypto');
const { User } = require('../models/User');

// REGISTER
async function register(req, res) {
  try {
    const { name, password } = req.body;
    const email = req.body.email?.trim().toLowerCase();

    // 1. Check required fields
    if (!name || !email || !password) {
      return res.status(400).json({
        message: 'All fields are required',
      });
    }

    // 2. Check password rules
    const passwordRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

    if (!passwordRegex.test(password)) {
      return res.status(400).json({
        message:
          'Password must contain at least 8 characters, ' +
          'one uppercase letter, one lowercase letter, ' +
          'one number and one special character',
      });
    }

    // 3. Check existing user
    const existingUser = await User.findOne({
      where: { email },
    });

    if (existingUser) {
      return res.status(409).json({
        message: 'Email is already registered',
      });
    }

    // 4. Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // 5. Generate activation token
    const activationToken = nodeCrypto.randomBytes(32).toString('hex');

    const hashedToken = nodeCrypto
      .createHash('sha256')
      .update(activationToken)
      .digest('hex');

    // 6. Create user
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      isActive: false,
      activationToken: hashedToken,
      activationTokenExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    // 7. Send activation email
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

    // 1. Hash received token
    const hashedToken = nodeCrypto
      .createHash('sha256')
      .update(token)
      .digest('hex');

    // 2. Find user by activation token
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

    // 3. Check token expiration
    if (
      !user.activationTokenExpires ||
      user.activationTokenExpires < new Date()
    ) {
      return res.status(400).json({
        message: 'Activation token has expired',
      });
    }

    // 4. Activate account
    user.isActive = true;
    user.activationToken = null;
    user.activationTokenExpires = null;

    await user.save();

    return res.status(200).json({
      message: 'Account activated successfully!',
    });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(error);

    return res.status(500).json({
      message: 'Internal server error',
    });
  }
}

// LOGIN
async function login(req, res) {
  try {
    const { password } = req.body;
    const email = req.body.email?.trim().toLowerCase();

    // 1. Check required fields
    if (!email || !password) {
      return res.status(400).json({
        message: 'Email and password are required',
      });
    }

    // 2. Find user
    const user = await User.findOne({
      where: { email },
    });

    if (!user) {
      return res.status(401).json({
        message: 'Invalid email or password',
      });
    }

    // 3. Check password
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        message: 'Invalid email or password',
      });
    }

    // 4. Check account activation
    if (!user.isActive) {
      return res.status(403).json({
        message: 'Please activate your email before logging in',
      });
    }

    // 5. Regenerate session after successful authentication
    req.session.regenerate((error) => {
      if (error) {
        return res.status(500).json({
          message: 'Unable to create session',
        });
      }

      req.session.userId = user.id;

      // 6. Save session
      req.session.save((saveError) => {
        if (saveError) {
          return res.status(500).json({
            message: 'Unable to save session',
          });
        }

        return res.status(200).json({
          message: 'Login successful',
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
          },
        });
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

    return res.status(200).json({
      message: 'Logout successful',
    });
  });
}

module.exports = {
  register,
  activate,
  login,
  logout,
};
