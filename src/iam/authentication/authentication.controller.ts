import { Body, Controller, HttpCode, HttpStatus, Patch, Post, Res } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { toFileStream } from 'qrcode';

import { ActiveUser } from '../decorators/active-user.decorator';
import { ActiveUserData } from '../interfaces';
import { AUTH_RATE_LIMITS } from './auth-rate-limits';
import { AuthenticationService } from './authentication.service';
import { Auth } from './decorators/auth.decorator';
import { ChangeEmailDto } from './dto/change-email.dto/change-email.dto';
import { ChangePasswordDto } from './dto/change-password.dto/change-password.dto';
import { ConfirmEmailChangeDto } from './dto/confirm-email-change.dto/confirm-email-change.dto';
import { ConfirmTfaDto } from './dto/confirm-tfa.dto/confirm-tfa.dto';
import { DisableTfaDto } from './dto/disable-tfa.dto/disable-tfa.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto/forgot-password.dto';
import { RefreshTokenDto } from './dto/refresh-token/refresh-token.dto';
import { ResendVerificationDto } from './dto/resend-verification.dto/resend-verification.dto';
import { ResetPasswordDto } from './dto/reset-password.dto/reset-password.dto';
import { SetupTfaDto } from './dto/setup-tfa.dto/setup-tfa.dto';
import { SignInDto } from './dto/sign-in.dto/sign-in.dto';
import { SignUpDto } from './dto/sign-up.dto/sign-up.dto';
import { VerifyEmailDto } from './dto/verify-email.dto/verify-email.dto';
import { EmailVerificationService } from './email-verification.service';
import { AuthType } from './enums/auth-type.enum';
import { OtpAuthenticationService } from './otp-authentication.service';
import { PasswordResetService } from './password-reset.service';

@Auth(AuthType.None)
@Controller('authentication')
export class AuthenticationController {
  constructor(
    private readonly authService: AuthenticationService,
    private readonly otpAuthService: OtpAuthenticationService,
    private readonly emailVerificationService: EmailVerificationService,
    private readonly passwordResetService: PasswordResetService,
  ) {}

  @Throttle(AUTH_RATE_LIMITS.signUp)
  @Post('sign-up')
  signUp(@Body() signUpDto: SignUpDto) {
    return this.authService.signUp(signUpDto);
  }

  @Throttle(AUTH_RATE_LIMITS.signIn)
  @HttpCode(HttpStatus.OK)
  @Post('sign-in')
  signIn(@Body() signInDto: SignInDto) {
    return this.authService.signIn(signInDto);
  }

  @Throttle(AUTH_RATE_LIMITS.refresh)
  @HttpCode(HttpStatus.OK)
  @Post('refresh-tokens')
  refreshTokens(@Body() refreshTokenDto: RefreshTokenDto) {
    return this.authService.refreshTokens(refreshTokenDto);
  }

  @Auth(AuthType.Bearer)
  @Throttle(AUTH_RATE_LIMITS.tfa)
  @HttpCode(HttpStatus.OK)
  @Post('2fa/generate')
  async generateQrCode(@ActiveUser() activeUser: ActiveUserData, @Body() dto: SetupTfaDto, @Res() response: Response) {
    const { uri } = await this.otpAuthService.prepareSetup(activeUser.sub, dto.currentPassword, dto.tfaCode);

    response.type('png');
    toFileStream(response, uri);
  }

  @Auth(AuthType.Bearer)
  @Throttle(AUTH_RATE_LIMITS.tfa)
  @HttpCode(HttpStatus.NO_CONTENT)
  @Post('2fa/confirm')
  async confirmTfa(@ActiveUser() activeUser: ActiveUserData, @Body() dto: ConfirmTfaDto): Promise<void> {
    await this.otpAuthService.confirmSetup(activeUser.sub, dto.code);
  }

  @Auth(AuthType.Bearer)
  @Throttle(AUTH_RATE_LIMITS.tfa)
  @HttpCode(HttpStatus.NO_CONTENT)
  @Post('2fa/disable')
  async disableTfa(@ActiveUser() activeUser: ActiveUserData, @Body() dto: DisableTfaDto): Promise<void> {
    await this.authService.disableTfa(activeUser.sub, dto.currentPassword, dto.code);
  }

  @Throttle(AUTH_RATE_LIMITS.confirmation)
  @HttpCode(HttpStatus.OK)
  @Post('verify-email')
  async verifyEmail(@Body() dto: VerifyEmailDto) {
    await this.emailVerificationService.verifyEmail(dto.token);

    return {
      message: 'Email confirmed successfully',
    };
  }

  @Throttle(AUTH_RATE_LIMITS.email)
  @HttpCode(HttpStatus.OK)
  @Post('resend-verification')
  async resendVerification(@Body() dto: ResendVerificationDto) {
    await this.authService.resendVerification(dto.email);

    return {
      message: 'If your account requires verification, an email will be sent',
    };
  }

  @Auth(AuthType.Bearer)
  @HttpCode(HttpStatus.NO_CONTENT)
  @Post('sign-out')
  async signOut(@ActiveUser() activeUser: ActiveUserData): Promise<void> {
    await this.authService.signOut(activeUser.sub);
  }

  @Throttle(AUTH_RATE_LIMITS.email)
  @HttpCode(HttpStatus.OK)
  @Post('forgot-password')
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    await this.authService.forgotPassword(dto.email);

    return {
      message: 'If your account supports password reset, an email will be sent',
    };
  }

  @Throttle(AUTH_RATE_LIMITS.confirmation)
  @HttpCode(HttpStatus.OK)
  @Post('reset-password')
  async resetPassword(@Body() dto: ResetPasswordDto) {
    await this.passwordResetService.resetPassword(dto);

    return {
      message: 'Password reset successfully. Please sign in',
    };
  }

  @Auth(AuthType.Bearer)
  @Throttle(AUTH_RATE_LIMITS.changePassword)
  @HttpCode(HttpStatus.NO_CONTENT)
  @Patch('change-password')
  async changePassword(@ActiveUser() activeUser: ActiveUserData, @Body() dto: ChangePasswordDto): Promise<void> {
    await this.authService.changePassword(activeUser.sub, dto);
  }

  @Auth(AuthType.Bearer)
  @Throttle(AUTH_RATE_LIMITS.email)
  @HttpCode(HttpStatus.OK)
  @Post('change-email')
  async requestEmailChange(@ActiveUser() activeUser: ActiveUserData, @Body() dto: ChangeEmailDto) {
    await this.authService.requestEmailChange(activeUser.sub, dto);

    return {
      message: 'A confirmation email has been sent to your new email address',
    };
  }

  @Throttle(AUTH_RATE_LIMITS.confirmation)
  @HttpCode(HttpStatus.OK)
  @Post('confirm-email-change')
  async confirmEmailChange(@Body() dto: ConfirmEmailChangeDto) {
    await this.authService.confirmEmailChange(dto.token);

    return {
      message: 'Email changed successfully. Please sign in with your new email',
    };
  }
}
