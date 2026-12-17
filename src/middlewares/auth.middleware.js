import { ApiError } from '../exceptions/api.error.js';
import { jwtService } from '../services/jwt.service.js';
import { tokenService } from '../services/token.service.js';

function getUserFromAccessToken(req) {
  const match = /^Bearer ([^\s]+)$/i.exec(req.get('Authorization') ?? '');
  const payload = match && jwtService.verifyAccessToken(match[1]);

  return payload && tokenService.getUser(payload);
}

export const authMiddleware = async (req, res, next) => {
  const user = await getUserFromAccessToken(req);

  if (!user) {
    throw ApiError.unauthorized();
  }

  req.user = user;
  next();
};

export const guestOnly = async (req, res, next) => {
  if (
    (await getUserFromAccessToken(req)) ||
    (await tokenService.hasRefreshSession(req.cookies.refreshToken))
  ) {
    throw ApiError.forbidden('You are already signed in');
  }

  next();
};
