import dotenv from 'dotenv';

dotenv.config({ quiet: true });

export const config = {
  clientOrigin: process.env.CLIENT_HOST || 'http://localhost:5173',
  port: Number(process.env.PORT ?? 3005),
  production: process.env.NODE_ENV === 'production',
  accessSecret: process.env.JWT_ACCESS_SECRET,
  refreshSecret: process.env.JWT_REFRESH_SECRET,
};

export function validateConfig() {
  const clientUrl = new URL(config.clientOrigin);

  if (
    !['http:', 'https:'].includes(clientUrl.protocol) ||
    clientUrl.origin !== config.clientOrigin ||
    (config.production && clientUrl.protocol !== 'https:')
  ) {
    throw new Error('CLIENT_HOST must be an origin (HTTPS in production).');
  }

  if (
    Buffer.byteLength(config.accessSecret ?? '') < 32 ||
    Buffer.byteLength(config.refreshSecret ?? '') < 32 ||
    config.accessSecret === config.refreshSecret
  ) {
    throw new Error(
      'Configure two different JWT secrets of at least 32 bytes.',
    );
  }

  if (
    !Number.isInteger(config.port) ||
    config.port < 0 ||
    config.port > 65535
  ) {
    throw new Error('PORT must be a valid TCP port.');
  }

  if (Boolean(process.env.SMTP_USER) !== Boolean(process.env.SMTP_PASS)) {
    throw new Error(
      'Configure both SMTP_USER and SMTP_PASS, or leave both empty.',
    );
  }
}
