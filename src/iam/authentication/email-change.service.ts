import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { HashingService } from '../hashing';
import { ChangeEmailDto } from './dto/change-email.dto/change-email.dto';
import { Prisma } from '../../../generated/prisma/client';
import { RefreshTokenIdsStorage } from './refresh-token-ids.storage';

const TOKEN_TTL_MS = 60 * 60 * 1000;

@Injectable()
export class EmailChangeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly hashingService: HashingService,
    private readonly refreshTokenIdsStorage: RefreshTokenIdsStorage,
  ) {}

  async requestChange(userId: string, dto: ChangeEmailDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        passwordHash: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (!user.email || !user.passwordHash) {
      throw new BadRequestException('Email change is unavailable');
    }

    const passwordMatches = await this.hashingService.compare(dto.currentPassword, user.passwordHash);

    if (!passwordMatches) {
      throw new BadRequestException('Current password is incorrect');
    }

    if (user.email === dto.newEmail) {
      throw new BadRequestException('New email must differ from the current email');
    }

    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.newEmail },
      select: { id: true },
    });

    if (existingUser) {
      throw new ConflictException('Email is already registered');
    }

    const token = randomBytes(32).toString('hex');

    await this.prisma.emailChangeToken.create({
      data: {
        userId,
        newEmail: dto.newEmail,
        tokenHash: this.hashToken(token),
        expiresAt: new Date(Date.now() + TOKEN_TTL_MS),
      },
    });

    return {
      token,
      newEmail: dto.newEmail,
    };
  }

  async confirmChange(token: string) {
    const tokenHash = this.hashToken(token);

    const result = await this.prisma
      .$transaction(async (tx) => {
        const now = new Date();

        const emailChangeToken = await tx.emailChangeToken.findUnique({
          where: { tokenHash },
        });

        if (!emailChangeToken || emailChangeToken.usedAt || emailChangeToken.expiresAt <= now) {
          throw new BadRequestException('Email change link is invalid or expired');
        }

        const user = await tx.user.findUnique({
          where: { id: emailChangeToken.userId },
          select: { email: true },
        });

        if (!user || !user.email) {
          throw new BadRequestException('Email change is unavailable');
        }

        const consumed = await tx.emailChangeToken.updateMany({
          where: {
            id: emailChangeToken.id,
            usedAt: null,
            expiresAt: { gt: now },
          },
          data: { usedAt: now },
        });

        if (consumed.count !== 1) {
          throw new BadRequestException('Email change link is invalid or expired');
        }

        const updated = await tx.user.updateMany({
          where: {
            id: emailChangeToken.userId,
            email: user.email,
          },
          data: {
            email: emailChangeToken.newEmail,
            emailVerifiedAt: now,
          },
        });

        if (updated.count !== 1) {
          throw new BadRequestException('Email has changed. Please request a new confirmation link');
        }

        await tx.emailChangeToken.updateMany({
          where: {
            userId: emailChangeToken.userId,
            usedAt: null,
          },
          data: { usedAt: now },
        });

        await tx.emailVerificationToken.updateMany({
          where: {
            userId: emailChangeToken.userId,
            usedAt: null,
          },
          data: { usedAt: now },
        });

        await tx.passwordResetToken.updateMany({
          where: {
            userId: emailChangeToken.userId,
            usedAt: null,
          },
          data: { usedAt: now },
        });

        return {
          userId: emailChangeToken.userId,
          oldEmail: user.email,
          newEmail: emailChangeToken.newEmail,
        };
      })
      .catch((error: unknown) => {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          throw new ConflictException('Email is already registered');
        }

        throw error;
      });

    await this.refreshTokenIdsStorage.invalidate(result.userId);

    return result;
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
