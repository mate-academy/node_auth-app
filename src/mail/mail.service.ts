import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import type { Prisma } from '../../generated/prisma/client';
import { MailOutboxService } from './mail-outbox.service';

@Injectable()
export class MailService {
  private readonly frontendUrl: string;

  constructor(
    configService: ConfigService,
    private readonly outbox: MailOutboxService,
  ) {
    this.frontendUrl = configService.getOrThrow<string>('FRONTEND_URL');
  }

  queueVerificationEmail(tx: Prisma.TransactionClient, email: string, token: string): Promise<void> {
    const url = this.createLink('/verify-email', token);

    return this.outbox.enqueue(tx, {
      to: email,
      subject: 'Verify your email address',
      text: [
        'Please verify your email address using the link below:',
        '',
        url,
        '',
        'This link expires in 24 hours.',
        'If you did not create an account, please ignore this email.',
      ].join('\n'),
    });
  }

  queuePasswordResetEmail(tx: Prisma.TransactionClient, email: string, token: string): Promise<void> {
    const url = this.createLink('/reset-password', token);

    return this.outbox.enqueue(tx, {
      to: email,
      subject: 'Reset your password',
      text: [
        'Use the link below to reset your password:',
        '',
        url,
        '',
        'This link expires in 1 hour.',
        'If you did not request a password reset, please ignore this email.',
      ].join('\n'),
    });
  }

  queueEmailChangeConfirmation(tx: Prisma.TransactionClient, email: string, token: string): Promise<void> {
    const url = this.createLink('/confirm-email-change', token);

    return this.outbox.enqueue(tx, {
      to: email,
      subject: 'Confirm your new email address',
      text: [
        'Use the link below to confirm your new email address:',
        '',
        url,
        '',
        'This link expires in 1 hour.',
        'If you did not request this change, please ignore this email.',
      ].join('\n'),
    });
  }

  queueEmailChangedNotification(tx: Prisma.TransactionClient, email: string): Promise<void> {
    return this.outbox.enqueue(tx, {
      to: email,
      subject: 'Your account email address has changed',
      text: [
        'The email address associated with your account has changed.',
        '',
        'If you made this change, no further action is required.',
        'If you did not make this change, please contact support immediately.',
      ].join('\n'),
    });
  }

  private createLink(path: string, token: string): string {
    const url = new URL(path, this.frontendUrl);

    url.searchParams.set('token', token);

    return url.toString();
  }
}
