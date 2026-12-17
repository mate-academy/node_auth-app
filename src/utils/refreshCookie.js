import { config } from './config.js';

const name = 'refreshToken';
const options = {
  httpOnly: true,
  sameSite: 'lax',
  secure: config.production,
  path: '/auth',
};

export function setRefreshCookie(res, token, expiresAt) {
  // Clear the root cookie used before sessions gained a stable identifier.
  res.clearCookie(name, { ...options, path: '/' });
  res.cookie(name, token, { ...options, expires: expiresAt });
}

export function clearRefreshCookie(res) {
  res.clearCookie(name, options);
  res.clearCookie(name, { ...options, path: '/' });
}
