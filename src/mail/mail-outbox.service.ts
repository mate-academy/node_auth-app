import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createCipheriv, createDecipheriv, createHash, randomBytes, randomUUID } from 'node:crypto';

import type { Prisma } from '../../generated/prisma/client';

export interface OutboxMail {
  to: string;
  subject: string;
  text: string;
}

type MailPurpose = 'verify-email' | 'reset-password' | 'confirm-email-change';

@Injectable()
export class MailOutboxService {
  private readonly key: Buffer;

  constructor(config: ConfigService) {
    const key = config.getOrThrow<string>('MAIL_OUTBOX_ENCRYPTION_KEY');

    if (!/^[0-9a-f]{64}$/i.test(key)) {
      throw new Error('MAIL_OUTBOX_ENCRYPTION_KEY must contain exactly 64 hexadecimal characters');
    }

    this.key = Buffer.from(key, 'hex');
  }

  async enqueue(tx: Prisma.TransactionClient, mail: OutboxMail): Promise<void> {
    const id = randomUUID();
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.key, iv);

    cipher.setAAD(Buffer.from(`mail-outbox:v1:${id}`, 'utf8'));

    const ciphertext = Buffer.concat([cipher.update(JSON.stringify(mail), 'utf8'), cipher.final()]);

    const encryptedPayload = [
      'v1',
      iv.toString('base64url'),
      cipher.getAuthTag().toString('base64url'),
      ciphertext.toString('base64url'),
    ].join(':');

    await tx.mailOutbox.create({
      data: { id, encryptedPayload },
    });
  }

  async reserveCooldown(tx: Prisma.TransactionClient, purpose: MailPurpose, recipient: string): Promise<boolean> {
    const recipientHash = createHash('sha256').update(recipient.trim().toLowerCase()).digest('hex');

    const key = `${purpose}:${recipientHash}`;

    const affected = await tx.$executeRaw`
      INSERT INTO "mail_cooldowns" ("key", "next_allowed_at")
      VALUES (${key}, (CURRENT_TIMESTAMP AT TIME ZONE 'UTC') + INTERVAL '1 minute')
      ON CONFLICT ("key") DO UPDATE
      SET "next_allowed_at" = EXCLUDED."next_allowed_at"
      WHERE "mail_cooldowns"."next_allowed_at" <=
        (CURRENT_TIMESTAMP AT TIME ZONE 'UTC')
    `;

    return affected === 1;
  }

  decrypt(id: string, encryptedPayload: string): OutboxMail {
    const [version, iv, tag, ciphertext, ...extra] = encryptedPayload.split(':');

    if (version !== 'v1' || !iv || !tag || !ciphertext || extra.length) {
      throw new Error('Invalid mail outbox payload');
    }

    const decipher = createDecipheriv('aes-256-gcm', this.key, Buffer.from(iv, 'base64url'), { authTagLength: 16 });

    decipher.setAAD(Buffer.from(`mail-outbox:v1:${id}`, 'utf8'));
    decipher.setAuthTag(Buffer.from(tag, 'base64url'));

    const plaintext = Buffer.concat([decipher.update(Buffer.from(ciphertext, 'base64url')), decipher.final()]).toString(
      'utf8',
    );

    const mail: OutboxMail = JSON.parse(plaintext);

    if (!mail || typeof mail.to !== 'string' || typeof mail.subject !== 'string' || typeof mail.text !== 'string') {
      throw new Error('Invalid mail outbox message');
    }

    return mail;
  }
}
