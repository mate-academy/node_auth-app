'use strict';

const { randomUUID } = require('crypto');
const jwt = require('jsonwebtoken');
const {
  JWT_ACCESS_SECRET,
  JWT_REFRESH_SECRET,
  ACCESS_TOKEN_TTL,
  REFRESH_TOKEN_TTL,
} = require('../config');

const signAccess = (user) =>
  jwt.sign({ id: user.id }, JWT_ACCESS_SECRET, { expiresIn: ACCESS_TOKEN_TTL });

const signRefresh = (user) =>
  jwt.sign({ id: user.id }, JWT_REFRESH_SECRET, {
    expiresIn: REFRESH_TOKEN_TTL,
    jwtid: randomUUID(),
  });

const verify = (token, secret) => {
  try {
    return jwt.verify(token, secret);
  } catch {
    return null;
  }
};

const verifyAccess = (token) => verify(token, JWT_ACCESS_SECRET);

const verifyRefresh = (token) => verify(token, JWT_REFRESH_SECRET);

module.exports = {
  signAccess,
  signRefresh,
  verifyAccess,
  verifyRefresh,
};
