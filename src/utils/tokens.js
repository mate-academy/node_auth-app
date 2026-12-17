'use strict';

const { createHash, randomBytes } = require('crypto');

function hashToken(token) {
  return createHash('sha256').update(String(token)).digest('hex');
}

function createToken() {
  const token = randomBytes(32).toString('hex');

  return { token, hash: hashToken(token) };
}

module.exports = { createToken, hashToken };
