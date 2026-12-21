import { BadRequestException, Injectable } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { HashingService } from '../hashing';
import { RefreshTokenIdsStorage } from './refresh-token-ids.storage';
import { ResetPasswordDto } from './dto/reset-password.dto/reset-password.dto';

const TOKEN_TTL_MS = 60 * 60 * 1000;

@Injectable()
export class PasswordResetService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly hashingService: HashingService,
    private readonly refreshTokenIdsStorage: RefreshTokenIdsStorage,
  ) {}

  async createToken(userId: string): Promise<string> {
    const token = randomBytes(32).toString('hex');

    await this.prisma.passwordResetToken.create({
      data: {
        userId,
        tokenHash: this.hashToken(token),
        expiresAt: new Date(Date.now() + TOKEN_TTL_MS),
      },
    });

    return token;
  }

  async resetPassword(dto: ResetPasswordDto): Promise<void> {
    if (dto.password !== dto.passwordConfirmation) {
      throw new BadRequestException('Passwords do not match');
    }

    const tokenHash = this.hashToken(dto.token);

    const resetToken = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash },
    });

    if (!resetToken || resetToken.usedAt || resetToken.expiresAt <= new Date()) {
      throw new BadRequestException('Password reset link is invalid or expired');
    }

    const passwordHash = await this.hashingService.hash(dto.password);

    await this.prisma.$transaction(async (tx) => {
      const now = new Date();

      const consumed = await tx.passwordResetToken.updateMany({
        where: {
          id: resetToken.id,
          usedAt: null,
          expiresAt: { gt: now },
        },
        data: { usedAt: now },
      });

      if (consumed.count !== 1) {
        throw new BadRequestException('Password reset link is invalid or expired');
      }

      await tx.user.update({
        where: { id: resetToken.userId },
        data: {
          passwordHash,
          pendingTfaSecret: null,
          pendingTfaExpiresAt: null,
        },
      });

      await tx.passwordResetToken.updateMany({
        where: {
          userId: resetToken.userId,
          usedAt: null,
        },
        data: { usedAt: now },
      });

      await tx.emailChangeToken.updateMany({
        where: {
          userId: resetToken.userId,
          usedAt: null,
        },
        data: { usedAt: now },
      });
    });

    await this.refreshTokenIdsStorage.invalidate(resetToken.userId);
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
