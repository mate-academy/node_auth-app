'use strict';

const jwtService = require('./jwt.service');
const {
  models: { User, Token },
} = require('../models/models');
const { hashToken } = require('../utils/tokens');
const { setAuthCookies } = require('../utils/authCookies');

const create = async (res, user) => {
  const refreshToken = jwtService.signRefresh(user);

  await Token.create({
    userId: user.id,
    refreshToken: hashToken(refreshToken),
  });

  setAuthCookies(res, jwtService.signAccess(user), refreshToken);
};

const refresh = async (res, refreshToken) => {
  const payload = jwtService.verifyRefresh(refreshToken);

  if (!payload) {
    return null;
  }

  const token = await Token.findOne({
    where: {
      userId: payload.id,
      refreshToken: hashToken(refreshToken),
    },
    include: User,
  });

  if (!token) {
    return null;
  }

  const newRefreshToken = jwtService.signRefresh(token.User);

  token.refreshToken = hashToken(newRefreshToken);
  await token.save();

  setAuthCookies(res, jwtService.signAccess(token.User), newRefreshToken);

  return token.User;
};

const remove = (refreshToken) =>
  Token.destroy({ where: { refreshToken: hashToken(refreshToken) } });

const removeAll = (userId) => Token.destroy({ where: { userId } });

module.exports = {
  create,
  refresh,
  remove,
  removeAll,
};
