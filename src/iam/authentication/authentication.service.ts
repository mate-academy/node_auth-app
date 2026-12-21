import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { HashingService } from '../hashing';
import { SignUpDto } from './dto/sign-up.dto/sign-up.dto';
import { Prisma, type User } from '../../../generated/prisma/client';
import { SignInDto } from './dto/sign-in.dto/sign-in.dto';
import { ConfigType } from '@nestjs/config';
import jwtConfig from '../config/jwt.config';
import { JwtService } from '@nestjs/jwt';
import { ActiveUserData } from '../interfaces';
import { RefreshTokenDto } from './dto/refresh-token/refresh-token.dto';
import { InvalidatedRefreshTokenError, RefreshTokenIdsStorage } from './refresh-token-ids.storage';
import { randomUUID } from 'node:crypto';
import { Permission, PermissionType } from '../authorization/permission.type';
import { OtpAuthenticationService } from './otp-authentication.service';
import { MailService } from '../../mail/mail.service';
import { EmailVerificationService } from './email-verification.service';
import { PasswordResetService } from './password-reset.service';
import { ChangePasswordDto } from './dto/change-password.dto/change-password.dto';
import { EmailChangeService } from './email-change.service';
import { ChangeEmailDto } from './dto/change-email.dto/change-email.dto';
import { AuthAttemptsService } from './auth-attempts.service';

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
  ) {}

  async signUp(signUpDto: SignUpDto) {
    const email = signUpDto.email?.trim().toLowerCase();
    const phone = signUpDto.phone?.trim();

    if (!email && !phone) {
      throw new BadRequestException('Email or phone is required');
    }

    const passwordHash = await this.hashingService.hash(signUpDto.password);

    const user = await this.prisma.user
      .create({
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
      })
      .catch((error: unknown) => {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          throw new ConflictException('Email or phone is already registered');
        }

        throw error;
      });

    if (user.email) {
      const token = await this.emailVerificationService.createToken(user.id);

      await this.mailService.sendVerificationEmail(user.email, token);
    }

    return user;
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

    await this.authAttempts.assertAllowed('sign-in', identifier);

    if (!user || !user.passwordHash) {
      await this.authAttempts.recordFailure('sign-in', identifier);

      throw new UnauthorizedException('Invalid credentials');
    }

    const passwordMatches = await this.hashingService.compare(signInDto.password, user.passwordHash);

    if (!passwordMatches) {
      await this.authAttempts.recordFailure('sign-in', identifier);

      throw new UnauthorizedException('Invalid credentials');
    }

    await this.authAttempts.reset('sign-in', identifier);

    if (user.email && !user.emailVerifiedAt) {
      throw new ForbiddenException('Please verify your email address before signing in');
    }

    if (user.isTfaEnabled) {
      await this.authAttempts.assertAllowed('tfa-login', user.id);

      if (!signInDto.tfaCode || !user.tfaSecret) {
        await this.authAttempts.recordFailure('tfa-login', user.id);

        throw new UnauthorizedException('Invalid 2FA code');
      }

      const isValid = await this.otpAuthService.verifyUserCode(user.id, signInDto.tfaCode, user.tfaSecret);

      if (!isValid) {
        await this.authAttempts.recordFailure('tfa-login', user.id);

        throw new UnauthorizedException('Invalid 2FA code');
      }

      await this.authAttempts.reset('tfa-login', user.id);
    }

    return this.generateTokens(user);
  }

  async generateTokens(user: User) {
    const refreshTokenId = randomUUID();
    const permissions = user.permissions.filter((permission): permission is PermissionType =>
      Object.values(Permission).some((value) => value === permission),
    );
    const [accessToken, refreshToken] = await Promise.all([
      this.signToken<Omit<ActiveUserData, 'sub'>>(user.id, this.jwtConfiguration.accessTokenTtl, {
        email: user.email,
        phone: user.phone,
        role: user.role,
        permissions,
      }),
      this.signToken(user.id, this.jwtConfiguration.refreshTokenTtl, {
        refreshTokenId,
      }),
    ]);

    await this.refreshTokenIdsStorage.insert(user.id, refreshTokenId);

    return {
      accessToken,
      refreshToken,
    };
  }

  async refreshTokens(refreshTokenDto: RefreshTokenDto) {
    try {
      const { sub, refreshTokenId } = await this.jwtService.verifyAsync<
        Pick<ActiveUserData, 'sub'> & { refreshTokenId: string }
      >(refreshTokenDto.refreshToken, {
        secret: this.jwtConfiguration.secret,
        audience: this.jwtConfiguration.audience,
        issuer: this.jwtConfiguration.issuer,
      });
      const user = await this.prisma.user.findUniqueOrThrow({
        where: { id: sub },
      });

      const isValid = await this.refreshTokenIdsStorage.validate(user.id, refreshTokenId);

      if (isValid) {
        await this.refreshTokenIdsStorage.invalidate(user.id);
      } else {
        throw new Error('Refresh token is invalid');
      }

      return this.generateTokens(user);
    } catch (err) {
      if (err instanceof InvalidatedRefreshTokenError) {
        throw new UnauthorizedException('Access denied');
      }
      throw new UnauthorizedException();
    }
  }

  async resendVerification(email: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        emailVerifiedAt: true,
      },
    });

    if (!user || !user.email || user.emailVerifiedAt) {
      return;
    }

    const latestToken = await this.prisma.emailVerificationToken.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true },
    });

    if (latestToken && Date.now() - latestToken.createdAt.getTime() < 60_000) {
      return;
    }

    const token = await this.emailVerificationService.createToken(user.id);

    await this.mailService.sendVerificationEmail(user.email, token);
  }

  async signOut(userId: string): Promise<void> {
    await this.refreshTokenIdsStorage.invalidate(userId);
  }

  async requestEmailChange(userId: string, dto: ChangeEmailDto): Promise<void> {
    const { token, newEmail } = await this.emailChangeService.requestChange(userId, dto);

    await this.mailService.sendEmailChangeConfirmation(newEmail, token);
  }

  async confirmEmailChange(token: string): Promise<void> {
    const { oldEmail } = await this.emailChangeService.confirmChange(token);

    await this.mailService.sendEmailChangedNotification(oldEmail);
  }

  async forgotPassword(email: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        passwordHash: true,
      },
    });

    if (!user || !user.email || !user.passwordHash) {
      return;
    }

    const latestToken = await this.prisma.passwordResetToken.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      select: { createdAt: true },
    });

    if (latestToken && Date.now() - latestToken.createdAt.getTime() < 60_000) {
      return;
    }

    const token = await this.passwordResetService.createToken(user.id);

    await this.mailService.sendPasswordResetEmail(user.email, token);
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
        data: { passwordHash },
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
    });

    await this.refreshTokenIdsStorage.invalidate(userId);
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

  async disableTfa(userId: string, currentPassword: string, code: string): Promise<void> {
    await this.otpAuthService.disable(userId, currentPassword, code);

    await this.refreshTokenIdsStorage.invalidate(userId);
  }
}
