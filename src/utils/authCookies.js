'use strict';

const {
  IS_PRODUCTION,
  ACCESS_TOKEN_TTL,
  REFRESH_TOKEN_TTL,
} = require('../config');

const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: IS_PRODUCTION,
};

const setAuthCookies = (res, accessToken, refreshToken) => {
  res.cookie('accessToken', accessToken, {
    ...cookieOptions,
    maxAge: ACCESS_TOKEN_TTL * 1000,
  });

  res.cookie('refreshToken', refreshToken, {
    ...cookieOptions,
    maxAge: REFRESH_TOKEN_TTL * 1000,
  });
};

const clearAuthCookies = (res) => {
  res.clearCookie('accessToken', cookieOptions);
  res.clearCookie('refreshToken', cookieOptions);
};

module.exports = {
  setAuthCookies,
  clearAuthCookies,
};
