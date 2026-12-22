import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'node:crypto';

import { Prisma, type User } from '../../../generated/prisma/client';
import { MailOutboxService } from '../../mail/mail-outbox.service';
import { MailService } from '../../mail/mail.service';
import { PrismaService } from '../../prisma/prisma.service';
import { Permission, type PermissionType } from '../authorization/permission.type';
import jwtConfig from '../config/jwt.config';
import { HashingService } from '../hashing';
import { isRefreshTokenPayload, type AccessTokenPayload, type RefreshTokenPayload } from '../interfaces/token-payload';
import { AuthAttemptsService } from './auth-attempts.service';
import { ChangeEmailDto } from './dto/change-email.dto/change-email.dto';
import { ChangePasswordDto } from './dto/change-password.dto/change-password.dto';
import { RefreshTokenDto } from './dto/refresh-token/refresh-token.dto';
import { SignInDto } from './dto/sign-in.dto/sign-in.dto';
import { SignUpDto } from './dto/sign-up.dto/sign-up.dto';
import { EmailChangeService } from './email-change.service';
import { EmailVerificationService } from './email-verification.service';
import { OtpAuthenticationService } from './otp-authentication.service';
import { PasswordResetService } from './password-reset.service';
import { InvalidatedRefreshTokenError, RefreshTokenIdsStorage } from './refresh-token-ids.storage';

@Injectable()
export class AuthenticationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly hashingService: HashingService,
    private readonly jwtService: JwtService,
    @Inject(jwtConfig.KEY)
    private readonly jwtConfiguration: ConfigType<typeof jwtConfig>,
    private readonly refreshTokenIdsStorage: RefreshTokenIdsStorage,
    private readonly otpAuthService: OtpAuthenticationService,
    private readonly mailService: MailService,
    private readonly emailVerificationService: EmailVerificationService,
    private readonly passwordResetService: PasswordResetService,
    private readonly emailChangeService: EmailChangeService,
    private readonly authAttempts: AuthAttemptsService,
    private readonly mailOutbox: MailOutboxService,
  ) {}

  async signUp(signUpDto: SignUpDto) {
    const email = signUpDto.email?.trim().toLowerCase();
    const phone = signUpDto.phone?.trim();

    if (!email && !phone) {
      throw new BadRequestException('Email or phone is required');
    }

    const passwordHash = await this.hashingService.hash(signUpDto.password);

    try {
      return await this.prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            name: signUpDto.name,
            email,
            phone,
            passwordHash,
          },
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            createdAt: true,
          },
        });

        if (user.email) {
          await this.mailOutbox.reserveCooldown(tx, 'verify-email', user.email);

          const token = await this.emailVerificationService.createToken(user.id, tx);

          await this.mailService.queueVerificationEmail(tx, user.email, token);
        }

        return user;
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Email or phone is already registered');
      }

      throw error;
    }
  }

  async signIn(signInDto: SignInDto) {
    const email = signInDto.email?.trim().toLowerCase();
    const phone = signInDto.phone?.trim();

    if (!email && !phone) {
      throw new BadRequestException('Email or phone is required');
    }

    const user = email
      ? await this.prisma.user.findUnique({
          where: { email },
        })
      : await this.prisma.user.findUnique({
          where: { phone },
        });

    const identifier = user ? `user:${user.id}` : email ? `email:${email}` : `phone:${phone}`;

    await this.authAttempts.run('sign-in', identifier, async () => {
      if (!user || !user.passwordHash) {
        throw new UnauthorizedException('Invalid credentials');
      }

      const passwordMatches = await this.hashingService.compare(signInDto.password, user.passwordHash);

      if (!passwordMatches) {
        throw new UnauthorizedException('Invalid credentials');
      }
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (user.email && !user.emailVerifiedAt) {
      throw new ForbiddenException('Please verify your email address before signing in');
    }

    await this.verifySignInTfa(user, signInDto.tfaCode);

    return this.generateTokens(user);
  }

  async verifySignInTfa(user: Pick<User, 'id' | 'isTfaEnabled' | 'tfaSecret'>, code?: string): Promise<void> {
    if (!user.isTfaEnabled) {
      return;
    }

    if (!user.tfaSecret) {
      throw new UnauthorizedException('Two-factor authentication is unavailable');
    }

    if (!code) {
      throw new UnauthorizedException('Two-factor authentication code is required');
    }

    const encryptedSecret = user.tfaSecret;

    await this.authAttempts.run('tfa-login', user.id, async () => {
      const isValid = await this.otpAuthService.verifyUserCode(user.id, code, encryptedSecret);

      if (!isValid) {
        throw new UnauthorizedException('Invalid 2FA code');
      }
    });
  }

  async generateTokens(user: User, previousRefreshTokenId?: string) {
    const refreshTokenId = randomUUID();

    const permissions = user.permissions.filter((permission): permission is PermissionType =>
      Object.values(Permission).some((value) => value === permission),
    );

    const accessPayload: Omit<AccessTokenPayload, 'sub'> = {
      tokenUse: 'access',
      authVersion: user.authVersion,
      email: user.email,
      phone: user.phone,
      role: user.role,
      permissions,
    };

    const refreshPayload: Omit<RefreshTokenPayload, 'sub'> = {
      tokenUse: 'refresh',
      authVersion: user.authVersion,
      refreshTokenId,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.signToken(user.id, this.jwtConfiguration.accessTokenTtl, accessPayload),
      this.signToken(user.id, this.jwtConfiguration.refreshTokenTtl, refreshPayload),
    ]);

    if (previousRefreshTokenId !== undefined) {
      await this.refreshTokenIdsStorage.rotate(user.id, previousRefreshTokenId, refreshTokenId, user.authVersion);
    } else {
      await this.refreshTokenIdsStorage.insert(user.id, refreshTokenId, user.authVersion);
    }

    return { accessToken, refreshToken };
  }

  async refreshTokens(refreshTokenDto: RefreshTokenDto) {
    let payload: Record<string, unknown>;

    try {
      payload = await this.jwtService.verifyAsync<Record<string, unknown>>(refreshTokenDto.refreshToken, {
        secret: this.jwtConfiguration.secret,
        audience: this.jwtConfiguration.audience,
        issuer: this.jwtConfiguration.issuer,
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    if (!isRefreshTokenPayload(payload)) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
    });

    if (!user || user.authVersion !== payload.authVersion) {
      throw new UnauthorizedException('Session has been revoked');
    }

    try {
      return await this.generateTokens(user, payload.refreshTokenId);
    } catch (error) {
      if (error instanceof InvalidatedRefreshTokenError) {
        throw new UnauthorizedException('Refresh token has been revoked or already used');
      }

      throw error;
    }
  }

  async resendVerification(email: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: { email },
        select: {
          id: true,
          email: true,
          emailVerifiedAt: true,
        },
      });

      if (!user?.email || user.emailVerifiedAt) {
        return;
      }

      const reserved = await this.mailOutbox.reserveCooldown(tx, 'verify-email', user.email);

      if (!reserved) {
        return;
      }

      const token = await this.emailVerificationService.createToken(user.id, tx);

      await this.mailService.queueVerificationEmail(tx, user.email, token);
    });
  }

  async requestEmailChange(userId: string, dto: ChangeEmailDto): Promise<void> {
    await this.prisma.$transaction((tx) => this.emailChangeService.requestChange(userId, dto, tx));
  }

  async confirmEmailChange(token: string): Promise<void> {
    await this.emailChangeService.confirmChange(token);
  }

  async forgotPassword(email: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: { email },
        select: {
          id: true,
          email: true,
          passwordHash: true,
        },
      });

      if (!user?.email || !user.passwordHash) {
        return;
      }

      const reserved = await this.mailOutbox.reserveCooldown(tx, 'reset-password', user.email);

      if (!reserved) {
        return;
      }

      const token = await this.passwordResetService.createToken(user.id, tx);

      await this.mailService.queuePasswordResetEmail(tx, user.email, token);
    });
  }

  async signOut(userId: string): Promise<void> {
    await this.refreshTokenIdsStorage.invalidate(userId);
  }

  async changePassword(userId: string, dto: ChangePasswordDto): Promise<void> {
    if (dto.newPassword !== dto.passwordConfirmation) {
      throw new BadRequestException('Passwords do not match');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { passwordHash: true },
    });

    if (!user || !user.passwordHash) {
      throw new BadRequestException('Password change is unavailable');
    }

    const passwordMatches = await this.hashingService.compare(dto.currentPassword, user.passwordHash);

    if (!passwordMatches) {
      throw new BadRequestException('Current password is incorrect');
    }

    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException('New password must differ from the current password');
    }

    const passwordHash = await this.hashingService.hash(dto.newPassword);

    await this.prisma.$transaction(async (tx) => {
      const updated = await tx.user.updateMany({
        where: {
          id: userId,
          passwordHash: user.passwordHash,
        },
        data: {
          passwordHash,
          authVersion: { increment: 1 },
          pendingTfaSecret: null,
          pendingTfaExpiresAt: null,
        },
      });

      if (updated.count !== 1) {
        throw new BadRequestException('Password has changed. Please try again');
      }

      await tx.passwordResetToken.updateMany({
        where: {
          userId,
          usedAt: null,
        },
        data: { usedAt: new Date() },
      });

      await tx.emailChangeToken.updateMany({
        where: {
          userId,
          usedAt: null,
        },
        data: { usedAt: new Date() },
      });
    });
  }

  async confirmTfa(userId: string, code: string): Promise<void> {
    await this.otpAuthService.confirmSetup(userId, code);
  }

  async disableTfa(userId: string, currentPassword: string, code: string): Promise<void> {
    await this.otpAuthService.disable(userId, currentPassword, code);
  }

  async verifyEmail(token: string) {
    const user = await this.emailVerificationService.verifyEmail(token);

    if (user.isTfaEnabled) {
      return {
        message: 'Email confirmed successfully. Please sign in with two-factor authentication',
        requiresSignIn: true,
      };
    }

    return {
      message: 'Email confirmed successfully',
      requiresSignIn: false,
      ...(await this.generateTokens(user)),
    };
  }

  private signToken<T>(userId: string, expiresIn: number, payload?: T) {
    return this.jwtService.signAsync(
      {
        sub: userId,
        ...payload,
      },
      {
        audience: this.jwtConfiguration.audience,
        issuer: this.jwtConfiguration.issuer,
        secret: this.jwtConfiguration.secret,
        expiresIn,
      },
    );
  }
}
