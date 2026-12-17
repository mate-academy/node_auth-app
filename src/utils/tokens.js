'use strict';

const { createHash, randomBytes } = require('crypto');

const hashToken = (token) => createHash('sha256').update(token).digest('hex');

const createToken = () => {
  const token = randomBytes(32).toString('hex');

  return { token, hash: hashToken(token) };
};

const getExpiryDate = (ttlSeconds) => new Date(Date.now() + ttlSeconds * 1000);

module.exports = {
  hashToken,
  createToken,
  getExpiryDate,
};
