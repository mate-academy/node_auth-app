import { Injectable, Logger, OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';

import { PrismaService } from '../prisma/prisma.service';
import { MailOutboxService, type OutboxMail } from './mail-outbox.service';

const POLL_MS = 2_000;
const MAX_ATTEMPTS = 5;
const MAX_AGE_MS = 30 * 60_000;

type SendResult = 'accepted' | 'retry' | 'failed';

type ClaimedMail = {
  id: string;
  encryptedPayload: string;
  attempts: number;
  createdAt: Date;
};

@Injectable()
export class MailOutboxWorker implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(MailOutboxWorker.name);
  private readonly apiKey: string;
  private readonly from: string;
  private timer?: ReturnType<typeof setInterval>;
  private running?: Promise<void>;

  constructor(
    private readonly prisma: PrismaService,
    private readonly outbox: MailOutboxService,
    config: ConfigService,
  ) {
    this.apiKey = config.getOrThrow<string>('RESEND_API_KEY');
    this.from = config.getOrThrow<string>('MAIL_FROM');
  }

  onApplicationBootstrap(): void {
    this.timer = setInterval(() => {
      if (this.running) return;

      this.running = this.processOne()
        .catch(() => this.logger.error('Mail outbox processing failed'))
        .finally(() => {
          this.running = undefined;
        });
    }, POLL_MS);
  }

  async onModuleDestroy(): Promise<void> {
    clearInterval(this.timer);
    await this.running;
  }

  private async processOne(): Promise<void> {
    const lockToken = randomUUID();

    const [job] = await this.prisma.$queryRaw<ClaimedMail[]>`
      WITH candidate AS (
        SELECT id
        FROM mail_outbox
        WHERE sent_at IS NULL
          AND failed_at IS NULL
          AND next_attempt_at <= (CURRENT_TIMESTAMP AT TIME ZONE 'UTC')
          AND (
            locked_until IS NULL
            OR locked_until <= (CURRENT_TIMESTAMP AT TIME ZONE 'UTC')
          )
        ORDER BY next_attempt_at, created_at, id
        LIMIT 1
        FOR UPDATE SKIP LOCKED
      )
      UPDATE mail_outbox AS job
      SET locked_until =
            (CURRENT_TIMESTAMP AT TIME ZONE 'UTC') + INTERVAL '60 seconds',
          lock_token = ${lockToken}::uuid
      FROM candidate
      WHERE job.id = candidate.id
      RETURNING job.id,
                job.encrypted_payload AS "encryptedPayload",
                job.attempts,
                job.created_at AS "createdAt"
    `;

    if (!job) return;

    let result: SendResult = 'failed';
    let mail: OutboxMail | undefined;

    if (Date.now() - job.createdAt.getTime() < MAX_AGE_MS) {
      try {
        mail = this.outbox.decrypt(job.id, job.encryptedPayload);
      } catch {
        this.logger.error(`Cannot decrypt mail outbox job ${job.id}`);
      }
    }

    if (mail) {
      result = await this.send(job.id, mail);
    }

    const attempts = job.attempts + 1;
    const now = new Date();
    const retry = result === 'retry' && attempts < MAX_ATTEMPTS;

    const updated = await this.prisma.mailOutbox.updateMany({
      where: { id: job.id, lockToken },
      data: {
        attempts,
        lockToken: null,
        lockedUntil: null,
        ...(result === 'accepted'
          ? { sentAt: now, encryptedPayload: '' }
          : retry
            ? { nextAttemptAt: new Date(now.getTime() + 15_000 * 2 ** (attempts - 1)) }
            : { failedAt: now, encryptedPayload: '' }),
      },
    });

    if (updated.count === 1 && result !== 'accepted' && !retry) {
      this.logger.warn(`Mail outbox job ${job.id} failed permanently`);
    }
  }

  private async send(id: string, mail: OutboxMail): Promise<SendResult> {
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
          'Idempotency-Key': `mail-outbox/${id}`,
        },
        body: JSON.stringify({ from: this.from, ...mail }),
        signal: AbortSignal.timeout(15_000),
      });

      await response.body?.cancel();

      if (response.ok) return 'accepted';

      return [408, 409, 429].includes(response.status) || response.status >= 500 ? 'retry' : 'failed';
    } catch {
      return 'retry';
    }
  }
}
