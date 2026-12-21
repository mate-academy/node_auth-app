import { BadRequestException, ConflictException, Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { generateSecret, generateURI, verify } from 'otplib';

import { PrismaService } from '../../prisma/prisma.service';
import { HashingService } from '../hashing';
import { AuthAttemptsService, type AttemptScope } from './auth-attempts.service';
import { TfaSecretEncryptionService } from './tfa-secret-encryption.service';

const TFA_SETUP_TTL_MS = 10 * 60 * 1000;

@Injectable()
export class OtpAuthenticationService implements OnModuleInit {
  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly hashingService: HashingService,
    private readonly secretEncryption: TfaSecretEncryptionService,
    private readonly authAttempts: AuthAttemptsService,
  ) {}

  async onModuleInit(): Promise<void> {
    const users = await this.prisma.user.findMany({
      where: {
        tfaSecret: { not: null },
      },
      select: {
        id: true,
        tfaSecret: true,
      },
    });

    for (const user of users) {
      const secret = user.tfaSecret;

      if (!secret) {
        continue;
      }

      if (secret.startsWith('v1:')) {
        this.secretEncryption.decrypt(secret, user.id);
        continue;
      }

      if (!/^[A-Z2-7]+$/.test(secret)) {
        throw new Error('Legacy TFA secret has an unexpected format');
      }

      await this.prisma.user.updateMany({
        where: {
          id: user.id,
          tfaSecret: secret,
        },
        data: {
          tfaSecret: this.secretEncryption.encrypt(secret, user.id),
        },
      });
    }
  }

  generateSecret(accountLabel: string) {
    const secret = generateSecret();
    const appName = this.configService.getOrThrow<string>('TFA_APP_NAME');

    const uri = generateURI({
      issuer: appName,
      label: accountLabel,
      secret,
    });

    return { uri, secret };
  }

  async verifyCode(code: string, secret: string): Promise<boolean> {
    const result = await verify({
      token: code,
      secret,
    });

    return result.valid;
  }

  async verifyUserCode(userId: string, code: string, encryptedSecret: string): Promise<boolean> {
    const secret = this.secretEncryption.decrypt(encryptedSecret, userId);

    return this.verifyCode(code, secret);
  }

  async prepareSetup(userId: string, currentPassword: string, tfaCode?: string) {
    return this.runManagedAttempt('tfa-setup', userId, () =>
      this.performPrepareSetup(userId, currentPassword, tfaCode),
    );
  }

  async confirmSetup(userId: string, code: string): Promise<void> {
    await this.runManagedAttempt('tfa-confirm', userId, () => this.performConfirmSetup(userId, code));
  }

  async disable(userId: string, currentPassword: string, code: string): Promise<void> {
    await this.runManagedAttempt('tfa-disable', userId, () => this.performDisable(userId, currentPassword, code));
  }

  private async performPrepareSetup(userId: string, currentPassword: string, tfaCode?: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        email: true,
        phone: true,
        tfaSecret: true,
        passwordHash: true,
        isTfaEnabled: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (!user.passwordHash) {
      throw new BadRequestException('Password authentication is required for this operation');
    }

    const passwordMatches = await this.hashingService.compare(currentPassword, user.passwordHash);

    if (!passwordMatches) {
      throw new BadRequestException('Current password is incorrect');
    }

    if (user.isTfaEnabled) {
      if (!tfaCode || !user.tfaSecret) {
        throw new BadRequestException('Current two-factor authentication code is required');
      }

      const isValid = await this.verifyUserCode(userId, tfaCode, user.tfaSecret);

      if (!isValid) {
        throw new BadRequestException('Invalid two-factor authentication code');
      }
    }

    const accountLabel = user.email ?? user.phone ?? userId;
    const { secret, uri } = this.generateSecret(accountLabel);
    const encryptedSecret = this.secretEncryption.encrypt(secret, userId);

    const saved = await this.prisma.user.updateMany({
      where: {
        id: userId,
        isTfaEnabled: user.isTfaEnabled,
        tfaSecret: user.tfaSecret,
        passwordHash: user.passwordHash,
      },
      data: {
        pendingTfaSecret: encryptedSecret,
        pendingTfaExpiresAt: new Date(Date.now() + TFA_SETUP_TTL_MS),
      },
    });

    if (saved.count !== 1) {
      throw new ConflictException('Account settings have changed. Please try again');
    }

    return { uri };
  }

  private async performConfirmSetup(userId: string, code: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        isTfaEnabled: true,
        tfaSecret: true,
        pendingTfaSecret: true,
        pendingTfaExpiresAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (!user.pendingTfaSecret || !user.pendingTfaExpiresAt || user.pendingTfaExpiresAt <= new Date()) {
      throw new BadRequestException('Two-factor setup is missing or expired. Generate a new QR code');
    }

    const secret = this.secretEncryption.decrypt(user.pendingTfaSecret, userId);

    const isValid = await this.verifyCode(code, secret);

    if (!isValid) {
      throw new BadRequestException('Invalid two-factor authentication code');
    }

    const updated = await this.prisma.user.updateMany({
      where: {
        id: userId,
        isTfaEnabled: user.isTfaEnabled,
        tfaSecret: user.tfaSecret,
        pendingTfaSecret: user.pendingTfaSecret,
        pendingTfaExpiresAt: { gt: new Date() },
      },
      data: {
        tfaSecret: user.pendingTfaSecret,
        isTfaEnabled: true,
        pendingTfaSecret: null,
        pendingTfaExpiresAt: null,
      },
    });

    if (updated.count !== 1) {
      throw new ConflictException('Two-factor setup has changed or expired. Please try again');
    }
  }

  private async performDisable(userId: string, currentPassword: string, code: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        passwordHash: true,
        isTfaEnabled: true,
        tfaSecret: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (!user.passwordHash) {
      throw new BadRequestException('Password authentication is required for this operation');
    }

    const passwordMatches = await this.hashingService.compare(currentPassword, user.passwordHash);

    if (!passwordMatches) {
      throw new BadRequestException('Current password is incorrect');
    }

    if (!user.isTfaEnabled || !user.tfaSecret) {
      throw new BadRequestException('Two-factor authentication is not enabled');
    }

    const isValid = await this.verifyUserCode(userId, code, user.tfaSecret);

    if (!isValid) {
      throw new BadRequestException('Invalid two-factor authentication code');
    }

    const updated = await this.prisma.user.updateMany({
      where: {
        id: userId,
        isTfaEnabled: true,
        tfaSecret: user.tfaSecret,
        passwordHash: user.passwordHash,
      },
      data: {
        isTfaEnabled: false,
        tfaSecret: null,
        pendingTfaSecret: null,
        pendingTfaExpiresAt: null,
      },
    });

    if (updated.count !== 1) {
      throw new ConflictException('Account settings have changed. Please try again');
    }
  }

  private async runManagedAttempt<T>(scope: AttemptScope, userId: string, action: () => Promise<T>): Promise<T> {
    await this.authAttempts.assertAllowed(scope, userId);

    let result: T;

    try {
      result = await action();
    } catch (error) {
      if (error instanceof BadRequestException) {
        await this.authAttempts.recordFailure(scope, userId);
      }

      throw error;
    }

    await this.authAttempts.reset(scope, userId);

    return result;
  }
}
