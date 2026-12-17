import bcrypt from 'bcrypt';
import { ApiError } from '../exceptions/api.error.js';
import { User } from '../models/user.js';
import { accountLinkMinutes, createLinkToken } from '../utils/accountTokens.js';
import {
  emailMatches,
  replacePassword,
  requirePassword,
} from './account.service.js';
import { emailService } from './email.service.js';

async function changeName(id, name) {
  const [affectedRows, [user]] = await User.update(
    { name },
    { where: { id }, returning: ['id', 'name', 'email'] },
  );

  if (affectedRows !== 1) {
    throw ApiError.unauthorized();
  }

  return user;
}

async function changePassword(id, oldPassword, password) {
  const user = await requirePassword(id, oldPassword, 'oldPassword');
  const passwordHash = await bcrypt.hash(password, 10);

  await replacePassword(
    { id, passwordHash: user.passwordHash },
    passwordHash,
    ApiError.badRequest('Your password has already changed'),
  );
}

async function changeEmail(id, email, password) {
  const user = await requirePassword(id, password, 'password');

  if (user.email.toLowerCase() === email) {
    throw ApiError.badRequest('Bad request', {
      email: 'This is your current email',
    });
  }

  const emailTaken = await User.findOne({
    where: emailMatches(email),
    attributes: ['id'],
  });

  if (emailTaken) {
    throw ApiError.conflict('This email is already in use');
  }

  const link = createLinkToken(accountLinkMinutes);
  const [affectedRows] = await User.update(
    {
      pendingEmail: email,
      emailChangeTokenHash: link.hash,
      emailChangeTokenExpiresAt: link.expiresAt,
    },
    { where: { id, passwordHash: user.passwordHash, email: user.email } },
  );

  if (affectedRows !== 1) {
    throw ApiError.badRequest('Your account changed. Please try again.');
  }

  emailService.queueEmailChangeRequested(user.email, email);
  await emailService.sendEmailChange(email, link.token);
}

export const profileService = { changeName, changePassword, changeEmail };
