import { CONFIG_DEFAULTS } from './config.defaults';

function requiredString(config: Record<string, unknown>, name: string): string {
  const value = config[name];

  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`Environment variable ${name} is required`);
  }

  return value;
}

function positiveInteger(config: Record<string, unknown>, name: string, fallback: number): number {
  const value = config[name] ?? fallback;

  if (!/^\d+$/.test(String(value))) {
    throw new Error(`${name} must be a positive integer`);
  }

  const parsed = Number(value);

  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    throw new Error(`${name} must be a positive integer`);
  }

  return parsed;
}

function requiredUrl(config: Record<string, unknown>, name: string, protocols: string[]): string {
  const value = requiredString(config, name);

  try {
    const url = new URL(value);

    if (!protocols.includes(url.protocol) || !url.hostname) {
      throw new Error();
    }
  } catch {
    throw new Error(`${name} must be a valid URL`);
  }

  return value;
}

export function validateEnvironment(config: Record<string, unknown>) {
  const jwtSecret = requiredString(config, 'JWT_SECRET');

  if (Buffer.byteLength(jwtSecret, 'utf8') < 32) {
    throw new Error('JWT_SECRET must contain at least 32 bytes');
  }

  const port = positiveInteger(config, 'PORT', CONFIG_DEFAULTS.port);

  if (port > 65535) {
    throw new Error('PORT must not exceed 65535');
  }

  const tfaEncryptionKey = requiredString(config, 'TFA_ENCRYPTION_KEY');

  if (!/^[a-fA-F0-9]{64}$/.test(tfaEncryptionKey)) {
    throw new Error('TFA_ENCRYPTION_KEY must contain exactly 64 hexadecimal characters');
  }

  return {
    ...config,
    PORT: port,
    JWT_SECRET: jwtSecret,
    JWT_TOKEN_AUDIENCE: requiredString(config, 'JWT_TOKEN_AUDIENCE'),
    JWT_TOKEN_ISSUER: requiredString(config, 'JWT_TOKEN_ISSUER'),
    JWT_ACCESS_TOKEN_TTL: positiveInteger(config, 'JWT_ACCESS_TOKEN_TTL', CONFIG_DEFAULTS.accessTokenTtl),
    JWT_REFRESH_TOKEN_TTL: positiveInteger(config, 'JWT_REFRESH_TOKEN_TTL', CONFIG_DEFAULTS.refreshTokenTtl),
    DATABASE_URL: requiredUrl(config, 'DATABASE_URL', ['postgres:', 'postgresql:']),
    REDIS_URL: requiredUrl(config, 'REDIS_URL', ['redis:', 'rediss:']),
    FRONTEND_URL: requiredUrl(config, 'FRONTEND_URL', ['http:', 'https:']),
    RESEND_API_KEY: requiredString(config, 'RESEND_API_KEY'),
    MAIL_FROM: requiredString(config, 'MAIL_FROM'),
    GOOGLE_CLIENT_ID: requiredString(config, 'GOOGLE_CLIENT_ID'),
    TFA_APP_NAME: requiredString(config, 'TFA_APP_NAME'),
    TFA_ENCRYPTION_KEY: tfaEncryptionKey,
    THROTTLE_TTL_MS: positiveInteger(config, 'THROTTLE_TTL_MS', CONFIG_DEFAULTS.throttleTtlMs),
    THROTTLE_LIMIT: positiveInteger(config, 'THROTTLE_LIMIT', CONFIG_DEFAULTS.throttleLimit),
    AUTH_FAILURE_LIMIT: positiveInteger(config, 'AUTH_FAILURE_LIMIT', CONFIG_DEFAULTS.authFailureLimit),
    AUTH_FAILURE_WINDOW_MS: positiveInteger(config, 'AUTH_FAILURE_WINDOW_MS', CONFIG_DEFAULTS.authFailureWindowMs),
  };
}
