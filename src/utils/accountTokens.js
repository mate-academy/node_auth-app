import { createHash, randomBytes } from 'node:crypto';

export const activationLinkMinutes = 24 * 60;
export const accountLinkMinutes = 30;

export function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

export function createLinkToken(minutes) {
  const token = randomBytes(32).toString('hex');

  return {
    token,
    hash: hashToken(token),
    expiresAt: new Date(Date.now() + minutes * 60_000),
  };
}

export const clearPasswordReset = {
  passwordResetTokenHash: null,
  passwordResetTokenExpiresAt: null,
};

export const clearEmailChange = {
  pendingEmail: null,
  emailChangeTokenHash: null,
  emailChangeTokenExpiresAt: null,
};
