import bcrypt from 'bcrypt';
import { randomBytes } from 'node:crypto';
import { Op, UniqueConstraintError } from 'sequelize';
import { ApiError } from '../exceptions/api.error.js';
import { User } from '../models/user.js';
import { client } from '../utils/db.js';
import {
  accountLinkMinutes,
  activationLinkMinutes,
  clearEmailChange,
  clearPasswordReset,
  createLinkToken,
  hashToken,
} from '../utils/accountTokens.js';
import {
  emailMatches,
  linkMatches,
  replacePassword,
} from './account.service.js';
import { emailService } from './email.service.js';
import { tokenService } from './token.service.js';

const dummyPasswordHash = bcrypt.hash(randomBytes(32).toString('hex'), 10);
const activationCooldown = 60_000;
const resetCooldown = 60_000;
const invalidCredentials = () =>
  ApiError.unauthorized('Invalid email or password');
const invalidActivation = () =>
  ApiError.badRequest('Activation link is invalid, expired, or used');
const invalidReset = () =>
  ApiError.badRequest('Password reset link is invalid, expired, or used');
const invalidEmailChange = () =>
  ApiError.badRequest('Email change link is invalid, expired, or used');

async function register({ name, email, password }) {
  const link = createLinkToken(activationLinkMinutes);
  const passwordHash = await bcrypt.hash(password, 10);

  try {
    await User.create({
      name,
      email,
      passwordHash,
      activationToken: link.hash,
      activationTokenExpiresAt: link.expiresAt,
    });
  } catch (error) {
    if (error instanceof UniqueConstraintError) {
      throw ApiError.conflict('User already exists');
    }

    throw error;
  }

  emailService.queueActivation(email, link.token);
}

async function resendActivation(email) {
  const link = createLinkToken(activationLinkMinutes);
  const [affectedRows, [user]] = await User.update(
    { activationToken: link.hash, activationTokenExpiresAt: link.expiresAt },
    {
      returning: ['email'],
      where: {
        [Op.and]: emailMatches(email),
        isActivated: false,
        [Op.or]: [
          { activationTokenExpiresAt: null },
          {
            activationTokenExpiresAt: {
              [Op.lte]: new Date(link.expiresAt.getTime() - activationCooldown),
            },
          },
        ],
      },
    },
  );

  if (affectedRows === 1) {
    emailService.queueActivation(user.email, link.token);
  }
}

async function activate(token) {
  return client.transaction(async (transaction) => {
    const [affectedRows, [user]] = await User.update(
      {
        isActivated: true,
        activationToken: null,
        activationTokenExpiresAt: null,
      },
      {
        where: {
          isActivated: false,
          ...linkMatches(
            'activationToken',
            'activationTokenExpiresAt',
            hashToken(token),
          ),
        },
        returning: ['id', 'name', 'email'],
        transaction,
      },
    );

    if (affectedRows !== 1) {
      throw invalidActivation();
    }

    return tokenService.create(user, transaction);
  });
}

async function login({ email, password }) {
  const account = await User.findOne({
    where: emailMatches(email),
    attributes: ['id', 'passwordHash'],
  });
  const passwordHash = account?.passwordHash ?? (await dummyPasswordHash);

  if (!(await bcrypt.compare(password, passwordHash)) || !account) {
    throw invalidCredentials();
  }

  return client.transaction(async (transaction) => {
    const user = await User.findByPk(account.id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (
      user?.passwordHash !== passwordHash ||
      user.email.toLowerCase() !== email
    ) {
      throw invalidCredentials();
    }

    if (!user.isActivated) {
      throw ApiError.forbidden('Please activate your email');
    }

    return tokenService.create(user, transaction);
  });
}

async function forgotPassword(email) {
  const link = createLinkToken(accountLinkMinutes);
  const [affectedRows, [user]] = await User.update(
    {
      passwordResetTokenHash: link.hash,
      passwordResetTokenExpiresAt: link.expiresAt,
    },
    {
      returning: ['email'],
      where: {
        [Op.and]: emailMatches(email),
        isActivated: true,
        [Op.or]: [
          { passwordResetTokenExpiresAt: null },
          {
            passwordResetTokenExpiresAt: {
              [Op.lte]: new Date(link.expiresAt.getTime() - resetCooldown),
            },
          },
        ],
      },
    },
  );

  if (affectedRows === 1) {
    emailService.queuePasswordReset(user.email, link.token);
  }
}

async function resetPassword(token, password) {
  const passwordHash = await bcrypt.hash(password, 10);

  await replacePassword(
    linkMatches(
      'passwordResetTokenHash',
      'passwordResetTokenExpiresAt',
      hashToken(token),
    ),
    passwordHash,
    invalidReset(),
  );
}

async function confirmEmailChange(token) {
  let oldEmail;
  let newEmail;

  try {
    ({ oldEmail, newEmail } = await client.transaction(async (transaction) => {
      const match = linkMatches(
        'emailChangeTokenHash',
        'emailChangeTokenExpiresAt',
        hashToken(token),
      );
      const user = await User.findOne({
        where: match,
        attributes: ['id', 'email', 'pendingEmail'],
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!user?.pendingEmail) {
        throw invalidEmailChange();
      }

      const [affectedRows] = await User.update(
        {
          email: user.pendingEmail,
          ...clearEmailChange,
          ...clearPasswordReset,
        },
        { where: { id: user.id, ...match }, transaction },
      );

      if (affectedRows !== 1) {
        throw invalidEmailChange();
      }

      return { oldEmail: user.email, newEmail: user.pendingEmail };
    }));
  } catch (error) {
    if (error instanceof UniqueConstraintError) {
      throw ApiError.conflict('This email is already in use');
    }

    throw error;
  }

  emailService.queueEmailChanged(oldEmail, newEmail);
}

export const authService = {
  register,
  resendActivation,
  activate,
  login,
  forgotPassword,
  resetPassword,
  confirmEmailChange,
};
