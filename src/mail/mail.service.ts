import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';

@Injectable()
export class MailService {
  private readonly resend: Resend;

  private readonly from: string;

  private readonly frontendUrl: string;

  constructor(configService: ConfigService) {
    this.resend = new Resend(configService.getOrThrow<string>('RESEND_API_KEY'));
    this.from = configService.getOrThrow<string>('MAIL_FROM');
    this.frontendUrl = configService.getOrThrow<string>('FRONTEND_URL');
  }

  async sendVerificationEmail(email: string, token: string): Promise<void> {
    const verificationUrl = new URL('/verify-email', this.frontendUrl);

    verificationUrl.searchParams.set('token', token);

    const { error } = await this.resend.emails.send({
      from: this.from,
      to: email,
      subject: 'Verify your email address',
      text: [
        'Please verify your email address using the link below:',
        '',
        verificationUrl.toString(),
        '',
        'This link expires in 24 hours.',
        'If you did not create an account, please ignore this email.',
      ].join('\n'),
    });

    if (error) {
      throw new InternalServerErrorException('Failed to send verification email');
    }
  }
  async sendPasswordResetEmail(email: string, token: string): Promise<void> {
    const resetUrl = new URL('/reset-password', this.frontendUrl);

    resetUrl.searchParams.set('token', token);

    const { error } = await this.resend.emails.send({
      from: this.from,
      to: email,
      subject: 'Reset your password',
      text: [
        'Use the link below to reset your password:',
        '',
        resetUrl.toString(),
        '',
        'This link expires in 1 hour.',
        'If you did not request a password reset, please ignore this email.',
      ].join('\n'),
    });

    if (error) {
      throw new InternalServerErrorException('Failed to send password reset email');
    }
  }
}
