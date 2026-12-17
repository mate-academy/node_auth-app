import { randomUUID } from 'node:crypto';
import { Op } from 'sequelize';
import { Token } from '../models/token.js';
import { User } from '../models/user.js';
import { ApiError } from '../exceptions/api.error.js';
import { hashToken } from '../utils/accountTokens.js';
import { jwtService } from './jwt.service.js';

const sessionAge = 30 * 24 * 60 * 60 * 1000;
const profileAttributes = ['id', 'name', 'email'];

function sessionResponse(user, sessionId, refreshToken, expiresAt) {
  return {
    user: { id: user.id, name: user.name, email: user.email },
    accessToken: jwtService.generateAccessToken(user.id, sessionId),
    refreshToken,
    expiresAt,
  };
}

function activeSessionWhere({ id, sessionId }) {
  return { userId: id, sessionId, expiresAt: { [Op.gt]: new Date() } };
}

function findActiveSession(payload, conditions = {}) {
  return Token.findOne({
    where: { ...activeSessionWhere(payload), ...conditions },
    include: {
      model: User,
      attributes: profileAttributes,
      where: { isActivated: true },
    },
  });
}

export const tokenService = {
  async create(user, transaction) {
    const sessionId = randomUUID();
    const expiresAt = new Date(Date.now() + sessionAge);
    const refreshToken = jwtService.generateRefreshToken(
      user.id,
      sessionId,
      expiresAt,
    );

    await Token.create(
      {
        userId: user.id,
        sessionId,
        refreshTokenHash: hashToken(refreshToken),
        expiresAt,
      },
      { transaction },
    );

    return sessionResponse(user, sessionId, refreshToken, expiresAt);
  },

  async refresh(rawToken) {
    const payload = jwtService.verifyRefreshToken(rawToken);

    if (!payload) {
      throw ApiError.unauthorized();
    }

    const refreshTokenHash = hashToken(rawToken);
    const session = await findActiveSession(payload, { refreshTokenHash });

    if (!session) {
      throw ApiError.unauthorized();
    }

    const refreshToken = jwtService.generateRefreshToken(
      payload.id,
      payload.sessionId,
      session.expiresAt,
    );
    const [affectedRows] = await Token.update(
      { refreshTokenHash: hashToken(refreshToken) },
      { where: { ...activeSessionWhere(payload), refreshTokenHash } },
    );

    if (affectedRows !== 1) {
      throw ApiError.unauthorized();
    }

    return sessionResponse(
      session.user,
      payload.sessionId,
      refreshToken,
      session.expiresAt,
    );
  },

  async getUser(payload) {
    const session = await findActiveSession(payload);

    return session?.user;
  },

  async hasRefreshSession(refreshToken) {
    const payload = jwtService.verifyRefreshToken(refreshToken);

    return !!(
      payload &&
      (await findActiveSession(payload, {
        refreshTokenHash: hashToken(refreshToken),
      }))
    );
  },

  async logout(refreshToken) {
    const payload = jwtService.verifyRefreshToken(refreshToken);

    if (
      !payload ||
      !(await Token.destroy({
        where: {
          ...activeSessionWhere(payload),
          refreshTokenHash: hashToken(refreshToken),
        },
      }))
    ) {
      throw ApiError.unauthorized();
    }
  },

  removeByUserId(userId, transaction) {
    return Token.destroy({ where: { userId }, transaction });
  },
};
