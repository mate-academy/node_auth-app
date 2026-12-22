import { BadRequestException, Injectable } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';

import type { Prisma, User } from '../../../generated/prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class EmailVerificationService {
  constructor(private readonly prisma: PrismaService) {}

  async createToken(userId: string, tx: Prisma.TransactionClient): Promise<string> {
    const token = randomBytes(32).toString('hex');

    await tx.emailVerificationToken.create({
      data: {
        userId,
        tokenHash: this.hashToken(token),
        expiresAt: new Date(Date.now() + TOKEN_TTL_MS),
      },
    });

    return token;
  }

  async verifyEmail(token: string): Promise<User> {
    const tokenHash = this.hashToken(token);

    return this.prisma.$transaction(async (tx) => {
      const now = new Date();

      const verificationToken = await tx.emailVerificationToken.findUnique({
        where: { tokenHash },
      });

      if (!verificationToken || verificationToken.usedAt || verificationToken.expiresAt <= now) {
        throw new BadRequestException('Verification link is invalid or expired');
      }

      const consumed = await tx.emailVerificationToken.updateMany({
        where: {
          id: verificationToken.id,
          usedAt: null,
          expiresAt: { gt: now },
        },
        data: { usedAt: now },
      });

      if (consumed.count !== 1) {
        throw new BadRequestException('Verification link is invalid or expired');
      }

      const activated = await tx.user.updateMany({
        where: {
          id: verificationToken.userId,
          emailVerifiedAt: null,
        },
        data: { emailVerifiedAt: now },
      });

      if (activated.count !== 1) {
        throw new BadRequestException('Email is already verified');
      }

      await tx.emailVerificationToken.updateMany({
        where: {
          userId: verificationToken.userId,
          usedAt: null,
        },
        data: { usedAt: now },
      });

      return tx.user.findUniqueOrThrow({
        where: { id: verificationToken.userId },
      });
    });
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
