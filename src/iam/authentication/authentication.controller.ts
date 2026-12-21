import { Body, Controller, HttpCode, HttpStatus, Patch, Post, Res } from '@nestjs/common';
import { AuthenticationService } from './authentication.service';
import { SignUpDto } from './dto/sign-up.dto/sign-up.dto';
import { SignInDto } from './dto/sign-in.dto/sign-in.dto';
import { Auth } from './decorators/auth.decorator';
import { AuthType } from './enums/auth-type.enum';
import { RefreshTokenDto } from './dto/refresh-token/refresh-token.dto';
import { ActiveUser } from '../decorators/active-user.decorator';
import { ActiveUserData } from '../interfaces';
import { OtpAuthenticationService } from './otp-authentication.service';
import { EmailVerificationService } from './email-verification.service';
import { toFileStream } from 'qrcode';
import type { Response } from 'express';
import { VerifyEmailDto } from './dto/verify-email.dto/verify-email.dto';
import { ResendVerificationDto } from './dto/resend-verification.dto/resend-verification.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto/reset-password.dto';
import { PasswordResetService } from './password-reset.service';
import { ChangePasswordDto } from './dto/change-password.dto/change-password.dto';
import { ChangeEmailDto } from './dto/change-email.dto/change-email.dto';
import { ConfirmEmailChangeDto } from './dto/confirm-email-change.dto/confirm-email-change.dto';
import { SetupTfaDto } from './dto/setup-tfa.dto/setup-tfa.dto';
import { ConfirmTfaDto } from './dto/confirm-tfa.dto/confirm-tfa.dto';
import { DisableTfaDto } from './dto/disable-tfa.dto/disable-tfa.dto';

@Auth(AuthType.None)
@Controller('authentication')
export class AuthenticationController {
  constructor(
    private readonly authService: AuthenticationService,
    private readonly otpAuthService: OtpAuthenticationService,
    private readonly emailVerificationService: EmailVerificationService,
    private readonly passwordResetService: PasswordResetService,
  ) {}

  @Post('sign-up')
  signUp(@Body() signUpDto: SignUpDto) {
    return this.authService.signUp(signUpDto);
  }
  @HttpCode(HttpStatus.OK)
  @Post('sign-in')
  signIn(@Body() signInDto: SignInDto) {
    return this.authService.signIn(signInDto);
  }
  @HttpCode(HttpStatus.OK)
  @Post('refresh-tokens')
  refreshTokens(@Body() refreshTokenDto: RefreshTokenDto) {
    return this.authService.refreshTokens(refreshTokenDto);
  }
  @Auth(AuthType.Bearer)
  @HttpCode(HttpStatus.OK)
  @Post('2fa/generate')
  async generateQrCode(@ActiveUser() activeUser: ActiveUserData, @Body() dto: SetupTfaDto, @Res() response: Response) {
    const { uri } = await this.otpAuthService.prepareSetup(activeUser.sub, dto.currentPassword, dto.tfaCode);

    response.type('png');
    toFileStream(response, uri);
  }

  @Auth(AuthType.None)
  @HttpCode(HttpStatus.OK)
  @Post('verify-email')
  async verifyEmail(@Body() dto: VerifyEmailDto) {
    await this.emailVerificationService.verifyEmail(dto.token);

    return {
      message: 'Email confirmed successfully',
    };
  }

  @Auth(AuthType.None)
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

  @Auth(AuthType.None)
  @HttpCode(HttpStatus.OK)
  @Post('forgot-password')
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    await this.authService.forgotPassword(dto.email);

    return {
      message: 'If your account supports password reset, an email will be sent',
    };
  }

  @Auth(AuthType.None)
  @HttpCode(HttpStatus.OK)
  @Post('reset-password')
  async resetPassword(@Body() dto: ResetPasswordDto) {
    await this.passwordResetService.resetPassword(dto);

    return {
      message: 'Password reset successfully. Please sign in',
    };
  }

  @Auth(AuthType.Bearer)
  @HttpCode(HttpStatus.NO_CONTENT)
  @Patch('change-password')
  async changePassword(@ActiveUser() activeUser: ActiveUserData, @Body() dto: ChangePasswordDto): Promise<void> {
    await this.authService.changePassword(activeUser.sub, dto);
  }

  @Auth(AuthType.Bearer)
  @HttpCode(HttpStatus.OK)
  @Post('change-email')
  async requestEmailChange(@ActiveUser() activeUser: ActiveUserData, @Body() dto: ChangeEmailDto) {
    await this.authService.requestEmailChange(activeUser.sub, dto);

    return {
      message: 'A confirmation email has been sent to your new email address',
    };
  }

  @Auth(AuthType.None)
  @HttpCode(HttpStatus.OK)
  @Post('confirm-email-change')
  async confirmEmailChange(@Body() dto: ConfirmEmailChangeDto) {
    await this.authService.confirmEmailChange(dto.token);

    return {
      message: 'Email changed successfully. Please sign in with your new email',
    };
  }

  @Auth(AuthType.Bearer)
  @HttpCode(HttpStatus.NO_CONTENT)
  @Post('2fa/confirm')
  async confirmTfa(@ActiveUser() activeUser: ActiveUserData, @Body() dto: ConfirmTfaDto): Promise<void> {
    await this.otpAuthService.confirmSetup(activeUser.sub, dto.code);
  }

  @Auth(AuthType.Bearer)
  @HttpCode(HttpStatus.NO_CONTENT)
  @Post('2fa/disable')
  async disableTfa(@ActiveUser() activeUser: ActiveUserData, @Body() dto: DisableTfaDto): Promise<void> {
    await this.authService.disableTfa(activeUser.sub, dto.currentPassword, dto.code);
  }
}
