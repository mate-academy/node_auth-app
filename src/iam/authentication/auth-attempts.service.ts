import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash } from 'node:crypto';
import { RedisService } from '../../redis/redis.service';

export type AttemptScope = 'sign-in' | 'tfa-login' | 'tfa-setup' | 'tfa-confirm' | 'tfa-disable';

const RECORD_FAILURE_SCRIPT = `
  local attempts = redis.call('INCR', KEYS[1])

  if attempts == 1 then
    redis.call('PEXPIRE', KEYS[1], ARGV[1])
  end

  return attempts
`;

@Injectable()
export class AuthAttemptsService {
  private readonly failureLimit: number;

  private readonly failureWindowMs: number;

  constructor(
    private readonly redis: RedisService,
    configService: ConfigService,
  ) {
    this.failureLimit = configService.getOrThrow<number>('AUTH_FAILURE_LIMIT');
    this.failureWindowMs = configService.getOrThrow<number>('AUTH_FAILURE_WINDOW_MS');
  }

  async assertAllowed(scope: AttemptScope, identifier: string): Promise<void> {
    const stored = await this.redis.client.get(this.getKey(scope, identifier));

    if (stored !== null && Number(stored) >= this.failureLimit) {
      throw new HttpException('Too many failed attempts. Please try again later', HttpStatus.TOO_MANY_REQUESTS);
    }
  }

  async recordFailure(scope: AttemptScope, identifier: string): Promise<void> {
    await this.redis.client.eval(RECORD_FAILURE_SCRIPT, 1, this.getKey(scope, identifier), this.failureWindowMs);
  }

  async reset(scope: AttemptScope, identifier: string): Promise<void> {
    await this.redis.client.del(this.getKey(scope, identifier));
  }

  private getKey(scope: AttemptScope, identifier: string): string {
    const identifierHash = createHash('sha256').update(identifier).digest('hex');

    return `auth-attempts:${scope}:${identifierHash}`;
  }
}
