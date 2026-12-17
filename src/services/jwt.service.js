import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import { config } from '../utils/config.js';

const algorithm = 'HS256';
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;

function verify(token, secret, type) {
  try {
    const payload = jwt.verify(token, secret, { algorithms: [algorithm] });

    if (
      payload.type === type &&
      Number.isSafeInteger(payload.id) &&
      payload.id > 0 &&
      typeof payload.sessionId === 'string' &&
      uuid.test(payload.sessionId) &&
      Number.isSafeInteger(payload.exp) &&
      (type !== 'refresh' ||
        (typeof payload.jti === 'string' && uuid.test(payload.jti)))
    ) {
      return payload;
    }
  } catch {
    return null;
  }

  return null;
}

export const jwtService = {
  generateAccessToken(id, sessionId) {
    return jwt.sign({ id, sessionId, type: 'access' }, config.accessSecret, {
      algorithm,
      expiresIn: '15m',
    });
  },

  generateRefreshToken(id, sessionId, expiresAt) {
    return jwt.sign(
      {
        id,
        sessionId,
        type: 'refresh',
        exp: Math.floor(expiresAt.getTime() / 1000),
      },
      config.refreshSecret,
      { algorithm, jwtid: randomUUID() },
    );
  },

  verifyAccessToken(token) {
    return verify(token, config.accessSecret, 'access');
  },

  verifyRefreshToken(token) {
    return verify(token, config.refreshSecret, 'refresh');
  },
};
