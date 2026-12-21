export const CONFIG_DEFAULTS = {
  port: 3000,
  accessTokenTtl: 3600,
  refreshTokenTtl: 86400,
  throttleTtlMs: 60_000,
  throttleLimit: 60,
  authFailureLimit: 5,
  authFailureWindowMs: 15 * 60 * 1000,
} as const;
