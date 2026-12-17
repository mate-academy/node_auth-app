import bcrypt from 'bcrypt';
import { col, fn, Op, where as sqlWhere } from 'sequelize';
import { ApiError } from '../exceptions/api.error.js';
import { User } from '../models/user.js';
import { client } from '../utils/db.js';
import {
  clearEmailChange,
  clearPasswordReset,
} from '../utils/accountTokens.js';
import { tokenService } from './token.service.js';

export function emailMatches(email) {
  return sqlWhere(fn('lower', col('email')), email.trim().toLowerCase());
}

export function linkMatches(hashField, expiryField, hash) {
  return { [hashField]: hash, [expiryField]: { [Op.gt]: new Date() } };
}

export async function replacePassword(where, passwordHash, invalidRequest) {
  await client.transaction(async (transaction) => {
    const [affectedRows, [updatedUser]] = await User.update(
      { passwordHash, ...clearPasswordReset, ...clearEmailChange },
      { where, returning: ['id'], transaction },
    );

    if (affectedRows !== 1) {
      throw invalidRequest;
    }

    await tokenService.removeByUserId(updatedUser.id, transaction);
  });
}

export async function requirePassword(userId, password, field) {
  const user = await User.findByPk(userId, {
    attributes: ['id', 'email', 'passwordHash'],
  });

  if (!user) {
    throw ApiError.unauthorized();
  }

  if (!(await bcrypt.compare(password, user.passwordHash))) {
    throw ApiError.badRequest('Bad request', { [field]: 'Incorrect password' });
  }

  return user;
}
