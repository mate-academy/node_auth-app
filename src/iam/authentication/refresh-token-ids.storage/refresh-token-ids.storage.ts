import { ConflictException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { RedisService } from '../../../redis/redis.service';

export class InvalidatedRefreshTokenError extends Error {}

const INSERT_SCRIPT = `
  local current = redis.call('GET', KEYS[1])

  if current then
    local currentVersion = string.match(current, '^(%d+):')

    if currentVersion and tonumber(currentVersion) > tonumber(ARGV[1]) then
      return 0
    end
  end

  redis.call('SET', KEYS[1], ARGV[2], 'EX', ARGV[3])

  return 1
`;

const ROTATE_SCRIPT = `
  local current = redis.call('GET', KEYS[1])

  if current ~= ARGV[1] then
    return 0
  end

  redis.call('SET', KEYS[1], ARGV[2], 'EX', ARGV[3])

  return 1
`;

@Injectable()
export class RefreshTokenIdsStorage {
  private readonly refreshTokenTtl: number;

  constructor(
    private readonly redis: RedisService,
    configService: ConfigService,
  ) {
    this.refreshTokenTtl = configService.getOrThrow<number>('JWT_REFRESH_TOKEN_TTL');
  }

  async insert(userId: string, tokenId: string, authVersion: number): Promise<void> {
    const inserted = await this.redis.client.eval(
      INSERT_SCRIPT,
      1,
      this.getKey(userId),
      authVersion,
      this.getValue(authVersion, tokenId),
      this.refreshTokenTtl,
    );

    if (inserted !== 1) {
      throw new ConflictException('Account settings have changed. Please sign in again');
    }
  }

  async invalidate(userId: string): Promise<void> {
    await this.redis.client.del(this.getKey(userId));
  }

  async rotate(userId: string, expectedTokenId: string, newTokenId: string, authVersion: number): Promise<void> {
    const rotated = await this.redis.client.eval(
      ROTATE_SCRIPT,
      1,
      this.getKey(userId),
      this.getValue(authVersion, expectedTokenId),
      this.getValue(authVersion, newTokenId),
      this.refreshTokenTtl,
    );

    if (rotated !== 1) {
      throw new InvalidatedRefreshTokenError();
    }
  }

  private getKey(userId: string): string {
    return `user-${userId}`;
  }

  private getValue(authVersion: number, tokenId: string): string {
    return `${authVersion}:${tokenId}`;
  }
}
