import { Injectable, OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

export class InvalidatedRefreshTokenError extends Error {}

@Injectable()
export class RefreshTokenIdsStorage implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly redisClient: Redis;

  private readonly refreshTokenTtl: number;

  constructor(configService: ConfigService) {
    this.redisClient = new Redis(configService.getOrThrow<string>('REDIS_URL'), {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
    });

    this.refreshTokenTtl = configService.getOrThrow<number>('JWT_REFRESH_TOKEN_TTL');
  }

  async onApplicationBootstrap(): Promise<void> {
    await this.redisClient.connect();
  }

  async onApplicationShutdown(): Promise<void> {
    if (this.redisClient.status === 'ready') {
      await this.redisClient.quit();
    } else {
      this.redisClient.disconnect();
    }
  }

  async insert(userId: string, tokenId: string): Promise<void> {
    await this.redisClient.set(this.getKey(userId), tokenId, 'EX', this.refreshTokenTtl);
  }

  async validate(userId: string, tokenId: string): Promise<boolean> {
    const storedId = await this.redisClient.get(this.getKey(userId));

    if (storedId !== tokenId) {
      throw new InvalidatedRefreshTokenError();
    }

    return true;
  }

  async invalidate(userId: string): Promise<void> {
    await this.redisClient.del(this.getKey(userId));
  }

  private getKey(userId: string): string {
    return `user-${userId}`;
  }
}
