import { Role } from '../../../generated/prisma/enums';
import { ActiveUserData } from './active-user-data.interface';

export interface AccessTokenPayload extends ActiveUserData {
  tokenUse: 'access';
  authVersion: number;
}

export interface RefreshTokenPayload {
  sub: string;
  tokenUse: 'refresh';
  refreshTokenId: string;
  authVersion: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isUuid(value: unknown): value is string {
  return typeof value === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value);
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
}

function isAuthVersion(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

export function isAccessTokenPayload(value: unknown): value is AccessTokenPayload {
  if (!isRecord(value)) {
    return false;
  }

  return (
    value.tokenUse === 'access' &&
    isUuid(value.sub) &&
    isAuthVersion(value.authVersion) &&
    isNullableString(value.email) &&
    isNullableString(value.phone) &&
    Object.values(Role).some((role) => role === value.role) &&
    Array.isArray(value.permissions) &&
    value.permissions.every((permission: unknown) => typeof permission === 'string')
  );
}

export function isRefreshTokenPayload(value: unknown): value is RefreshTokenPayload {
  return (
    isRecord(value) &&
    value.tokenUse === 'refresh' &&
    isUuid(value.sub) &&
    isUuid(value.refreshTokenId) &&
    isAuthVersion(value.authVersion)
  );
}
