'use strict';

const bcrypt = require('bcrypt');
const { Op } = require('sequelize');
const { sequelize } = require('../db');
const {
  models: { User },
} = require('../models/models');
const emailService = require('./email.service');
const { hashToken, createToken, getExpiryDate } = require('../utils/tokens');
const { RESET_TOKEN_TTL, EMAIL_CHANGE_TOKEN_TTL } = require('../config');

const SALT_ROUNDS = 10;

const isActive = (user) => user.activationToken === null;

const getById = (id) => User.findByPk(id);

const getByEmail = (email) => User.findOne({ where: { email } });

const checkPassword = (user, password) =>
  bcrypt.compare(password, user.password);

const register = async ({ name, email, password }) => {
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const { token, hash } = createToken();

  await sequelize.transaction(async (transaction) => {
    await User.create(
      {
        name,
        email,
        password: passwordHash,
        activationToken: hash,
      },
      { transaction },
    );

    await emailService.sendActivationEmail(email, token);
  });
};

const activate = async (token) => {
  const user = await User.findOne({
    where: { activationToken: hashToken(token) },
  });

  if (!user) {
    return null;
  }

  user.activationToken = null;
  await user.save();

  return user;
};

const requestPasswordReset = async (user) => {
  const { token, hash } = createToken();

  user.resetToken = hash;
  user.resetTokenExpiresAt = getExpiryDate(RESET_TOKEN_TTL);
  await user.save();

  await emailService.sendPasswordResetEmail(user.email, token);
};

const getByResetToken = (token) =>
  User.findOne({
    where: {
      resetToken: hashToken(token),
      resetTokenExpiresAt: { [Op.gt]: new Date() },
    },
  });

const setPassword = async (user, password) => {
  user.password = await bcrypt.hash(password, SALT_ROUNDS);
  await user.save();
};

const resetPassword = async (user, password) => {
  user.resetToken = null;
  user.resetTokenExpiresAt = null;
  // The reset link came to this email, so it is confirmed as well
  user.activationToken = null;

  await setPassword(user, password);
};

const updateName = async (user, name) => {
  user.name = name;
  await user.save();
};

const requestEmailChange = async (user, email) => {
  const { token, hash } = createToken();

  user.pendingEmail = email;
  user.emailChangeToken = hash;
  user.emailChangeTokenExpiresAt = getExpiryDate(EMAIL_CHANGE_TOKEN_TTL);
  await user.save();

  await emailService.sendEmailChangeConfirmation(email, token);
};

const getByEmailChangeToken = (token) =>
  User.findOne({
    where: {
      emailChangeToken: hashToken(token),
      emailChangeTokenExpiresAt: { [Op.gt]: new Date() },
    },
  });

const cancelEmailChange = async (user) => {
  user.pendingEmail = null;
  user.emailChangeToken = null;
  user.emailChangeTokenExpiresAt = null;
  await user.save();
};

const confirmEmailChange = async (user) => {
  const oldEmail = user.email;

  user.email = user.pendingEmail;
  await cancelEmailChange(user);

  await emailService.sendEmailChangedNotice(oldEmail, user.email);
};

module.exports = {
  isActive,
  getById,
  getByEmail,
  checkPassword,
  register,
  activate,
  requestPasswordReset,
  getByResetToken,
  setPassword,
  resetPassword,
  updateName,
  requestEmailChange,
  getByEmailChangeToken,
  cancelEmailChange,
  confirmEmailChange,
};
