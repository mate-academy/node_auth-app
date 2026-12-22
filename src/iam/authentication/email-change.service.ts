import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';

import { Prisma } from '../../../generated/prisma/client';
import { MailOutboxService } from '../../mail/mail-outbox.service';
import { MailService } from '../../mail/mail.service';
import { PrismaService } from '../../prisma/prisma.service';
import { HashingService } from '../hashing';
import { ChangeEmailDto } from './dto/change-email.dto/change-email.dto';

const TOKEN_TTL_MS = 60 * 60 * 1000;

@Injectable()
export class EmailChangeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly hashingService: HashingService,
    private readonly mailService: MailService,
    private readonly mailOutbox: MailOutboxService,
  ) {}

  async requestChange(userId: string, dto: ChangeEmailDto, tx: Prisma.TransactionClient): Promise<void> {
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: {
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

    const existingUser = await tx.user.findUnique({
      where: { email: dto.newEmail },
      select: { id: true },
    });

    if (existingUser) {
      throw new ConflictException('Email is already registered');
    }

    const reserved = await this.mailOutbox.reserveCooldown(tx, 'confirm-email-change', dto.newEmail);

    if (!reserved) {
      throw new HttpException('Please wait before requesting another confirmation email', HttpStatus.TOO_MANY_REQUESTS);
    }

    const token = randomBytes(32).toString('hex');

    await tx.emailChangeToken.create({
      data: {
        userId,
        newEmail: dto.newEmail,
        tokenHash: this.hashToken(token),
        expiresAt: new Date(Date.now() + TOKEN_TTL_MS),
      },
    });

    await this.mailService.queueEmailChangeConfirmation(tx, dto.newEmail, token);
  }

  async confirmChange(token: string) {
    const tokenHash = this.hashToken(token);

    try {
      return await this.prisma.$transaction(async (tx) => {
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

        if (!user?.email) {
          throw new BadRequestException('Email change is unavailable');
        }

        const oldEmail = user.email;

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
            email: oldEmail,
          },
          data: {
            email: emailChangeToken.newEmail,
            emailVerifiedAt: now,
            authVersion: { increment: 1 },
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

        await this.mailService.queueEmailChangedNotification(tx, oldEmail);

        return {
          userId: emailChangeToken.userId,
          oldEmail,
          newEmail: emailChangeToken.newEmail,
        };
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Email is already registered');
      }

      throw error;
    }
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
