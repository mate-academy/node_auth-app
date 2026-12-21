import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;
const VERSION = 'v1';

@Injectable()
export class TfaSecretEncryptionService {
  private readonly key: Buffer;

  constructor(configService: ConfigService) {
    const key = configService.getOrThrow<string>('TFA_ENCRYPTION_KEY');

    if (!/^[a-fA-F0-9]{64}$/.test(key)) {
      throw new Error('Invalid TFA_ENCRYPTION_KEY');
    }

    this.key = Buffer.from(key, 'hex');
  }

  encrypt(secret: string, userId: string): string {
    const iv = randomBytes(IV_LENGTH);
    const cipher = createCipheriv(ALGORITHM, this.key, iv, {
      authTagLength: AUTH_TAG_LENGTH,
    });

    cipher.setAAD(this.getAdditionalData(userId));

    const encrypted = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);

    return [VERSION, iv.toString('hex'), cipher.getAuthTag().toString('hex'), encrypted.toString('hex')].join(':');
  }

  decrypt(value: string, userId: string): string {
    try {
      const parts = value.split(':');
      const [version, ivHex, tagHex, encryptedHex] = parts;

      if (
        parts.length !== 4 ||
        version !== VERSION ||
        !/^[a-f0-9]{24}$/.test(ivHex) ||
        !/^[a-f0-9]{32}$/.test(tagHex) ||
        !/^(?:[a-f0-9]{2})+$/.test(encryptedHex)
      ) {
        throw new Error('Invalid encrypted secret');
      }

      const decipher = createDecipheriv(ALGORITHM, this.key, Buffer.from(ivHex, 'hex'), {
        authTagLength: AUTH_TAG_LENGTH,
      });

      decipher.setAAD(this.getAdditionalData(userId));
      decipher.setAuthTag(Buffer.from(tagHex, 'hex'));

      const decrypted = Buffer.concat([decipher.update(Buffer.from(encryptedHex, 'hex')), decipher.final()]);

      return decrypted.toString('utf8');
    } catch {
      throw new InternalServerErrorException('Unable to decrypt the two-factor authentication secret');
    }
  }

  private getAdditionalData(userId: string): Buffer {
    return Buffer.from(`tfa:${VERSION}:${userId}`, 'utf8');
  }
}
