import { ApiError } from '../exceptions/api.error.js';
import { jwtService } from '../services/jwt.service.js';
import { tokenService } from '../services/token.service.js';

export const authMiddleware = async (req, res, next) => {
  const match = /^Bearer ([^\s]+)$/i.exec(req.get('Authorization') ?? '');
  const payload = match && jwtService.verifyAccessToken(match[1]);
  const user = payload && (await tokenService.getUser(payload));

  if (!user) {
    throw ApiError.unauthorized();
  }

  req.user = user;
  next();
};
