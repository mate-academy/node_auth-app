import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RedisService } from '../../../redis/redis.service';

export class InvalidatedRefreshTokenError extends Error {}

const ROTATE_REFRESH_TOKEN_SCRIPT = `
  local currentId = redis.call('GET', KEYS[1])

  if currentId ~= ARGV[1] then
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

  async insert(userId: string, tokenId: string): Promise<void> {
    await this.redis.client.set(this.getKey(userId), tokenId, 'EX', this.refreshTokenTtl);
  }

  async validate(userId: string, tokenId: string): Promise<boolean> {
    const storedId = await this.redis.client.get(this.getKey(userId));

    if (storedId !== tokenId) {
      throw new InvalidatedRefreshTokenError();
    }

    return true;
  }

  async invalidate(userId: string): Promise<void> {
    await this.redis.client.del(this.getKey(userId));
  }

  async rotate(userId: string, expectedTokenId: string, newTokenId: string): Promise<void> {
    const rotated = await this.redis.client.eval(
      ROTATE_REFRESH_TOKEN_SCRIPT,
      1,
      this.getKey(userId),
      expectedTokenId,
      newTokenId,
      this.refreshTokenTtl,
    );

    if (rotated !== 1) {
      throw new InvalidatedRefreshTokenError();
    }
  }

  private getKey(userId: string): string {
    return `user-${userId}`;
  }
}
