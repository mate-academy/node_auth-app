import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomUUID } from 'node:crypto';
import { RedisService } from '../../redis/redis.service';

export type AttemptScope = 'sign-in' | 'tfa-login' | 'tfa-setup' | 'tfa-confirm' | 'tfa-disable';

const ACQUIRE_SCRIPT = `
  if redis.call('EXISTS', KEYS[1]) == 0 then
    redis.call('HSET', KEYS[1], 'window', ARGV[1], 'count', 0)
    redis.call('PEXPIRE', KEYS[1], ARGV[2])
  end

  local count = tonumber(redis.call('HGET', KEYS[1], 'count'))

  if count >= tonumber(ARGV[3]) then
    return ''
  end

  redis.call('HINCRBY', KEYS[1], 'count', 1)

  return redis.call('HGET', KEYS[1], 'window')
`;

const RELEASE_SCRIPT = `
  if redis.call('HGET', KEYS[1], 'window') ~= ARGV[1] then
    return 0
  end

  local count = tonumber(redis.call('HGET', KEYS[1], 'count'))

  if count == nil or count <= 0 then
    return 0
  end

  local remaining = redis.call('HINCRBY', KEYS[1], 'count', -1)

  if remaining == 0 then
    redis.call('DEL', KEYS[1])
  end

  return 1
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

  async run<T>(scope: AttemptScope, identifier: string, action: () => Promise<T>): Promise<T> {
    const key = this.getKey(scope, identifier);

    const windowId = await this.redis.client.eval(
      ACQUIRE_SCRIPT,
      1,
      key,
      randomUUID(),
      this.failureWindowMs,
      this.failureLimit,
    );

    if (typeof windowId !== 'string' || windowId === '') {
      throw new HttpException('Too many failed attempts. Please try again later', HttpStatus.TOO_MANY_REQUESTS);
    }

    let result: T;

    try {
      result = await action();
    } catch (error) {
      if (!this.isRejectedAttempt(error)) {
        await this.release(key, windowId);
      }

      throw error;
    }

    await this.release(key, windowId);

    return result;
  }

  private isRejectedAttempt(error: unknown): boolean {
    if (!(error instanceof HttpException)) {
      return false;
    }

    const status = error.getStatus();

    return status === HttpStatus.BAD_REQUEST || status === HttpStatus.UNAUTHORIZED;
  }

  private async release(key: string, windowId: string): Promise<void> {
    await this.redis.client.eval(RELEASE_SCRIPT, 1, key, windowId);
  }

  private getKey(scope: AttemptScope, identifier: string): string {
    const identifierHash = createHash('sha256').update(identifier).digest('hex');

    return `auth-attempts:v2:${scope}:${identifierHash}`;
  }
}
