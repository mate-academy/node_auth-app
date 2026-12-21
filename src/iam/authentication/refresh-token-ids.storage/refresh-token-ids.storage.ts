import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RedisService } from '../../../redis/redis.service';

export class InvalidatedRefreshTokenError extends Error {}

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

  private getKey(userId: string): string {
    return `user-${userId}`;
  }
}
