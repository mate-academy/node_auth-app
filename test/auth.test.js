import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { createLinkToken, hashToken } from '../src/utils/accountTokens.js';
import {
  normalizeEmail,
  validateCurrentPassword,
  validateEmail,
  validateLinkToken,
  validateName,
  validatePassword,
} from '../src/utils/validators.js';

test('auth validators match the stored field limits', () => {
  assert.equal(
    normalizeEmail('  Example@Example.Test '),
    'example@example.test',
  );
  assert.equal(validateEmail('example@example.test'), undefined);
  assert.ok(validateEmail('example@example.t3st'));
  assert.ok(validateEmail('a'.repeat(250) + '@example.test'));
  assert.ok(validateName(' '));
  assert.ok(validateName('A'.repeat(256)));
  assert.equal(validateName('A'.repeat(255)), undefined);
  assert.ok(validateName('A\0B'));
  assert.equal(validatePassword('Ab1' + 'é'.repeat(34)), undefined);
  assert.ok(validateCurrentPassword('Ab1' + 'é'.repeat(35)));
});

test('email links use a random token and store its hash', () => {
  const first = createLinkToken(30);
  const second = createLinkToken(30);

  assert.equal(first.hash, hashToken(first.token));
  assert.ok(first.expiresAt > new Date());
  assert.equal(validateLinkToken(first.token), first.token);
  assert.throws(() => validateLinkToken('invalid'), { status: 400 });
  assert.ok(first.token !== second.token);
});

test('JWT types and session IDs are verified independently', async () => {
  process.env.JWT_ACCESS_SECRET = randomBytes(32).toString('hex');
  process.env.JWT_REFRESH_SECRET = randomBytes(32).toString('hex');

  const { jwtService } = await import('../src/services/jwt.service.js');
  const sessionId = randomUUID();
  const expiresAt = new Date(Date.now() + 60_000);
  const access = jwtService.generateAccessToken(1, sessionId);
  const refresh = jwtService.generateRefreshToken(1, sessionId, expiresAt);

  assert.equal(jwtService.verifyAccessToken(access)?.sessionId, sessionId);
  assert.equal(jwtService.verifyRefreshToken(refresh)?.sessionId, sessionId);
  assert.equal(jwtService.verifyAccessToken(refresh), null);
  assert.equal(jwtService.verifyRefreshToken(access), null);

  assert.ok(
    refresh !== jwtService.generateRefreshToken(1, sessionId, expiresAt),
  );
});
