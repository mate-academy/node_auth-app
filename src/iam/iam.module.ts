import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';

import { PrismaModule } from '../prisma/prisma.module';
import { EmailVerificationService } from './authentication/email-verification.service';
import {
  ApiKeysService,
  AuthenticationController,
  AuthenticationService,
  OtpAuthenticationService,
  RefreshTokenIdsStorage,
} from './authentication';
import { MailService } from '../mail/mail.service';
import { AccessTokenGuard, ApiKeyGuard, AuthenticationGuard } from './authentication/guards';
import { GoogleAuthenticationController, GoogleAuthenticationService } from './authentication/social';
import { PermissionsGuard, PoliciesGuard, RolesGuard } from './authorization/guards';
import { EmailDomainPolicyHandler, PolicyHandlerStorage } from './authorization/policies';
import jwtConfig from './config/jwt.config';
import { Argon2Service, HashingService } from './hashing';
import { PasswordResetService } from './authentication/password-reset.service';
import { EmailChangeService } from './authentication/email-change.service';
import { TfaSecretEncryptionService } from './authentication/tfa-secret-encryption.service';
import { AuthAttemptsService } from './authentication/auth-attempts.service';
import { MailOutboxService } from '../mail/mail-outbox.service';
import { MailOutboxWorker } from '../mail/mail-outbox.worker';

export const REQUEST_USER_KEY = 'user';

@Module({
  imports: [PrismaModule, ConfigModule.forFeature(jwtConfig), JwtModule.registerAsync(jwtConfig.asProvider())],
  controllers: [AuthenticationController, GoogleAuthenticationController],
  providers: [
    {
      provide: HashingService,
      useClass: Argon2Service,
    },
    MailOutboxService,
    MailOutboxWorker,
    AuthAttemptsService,
    MailService,
    TfaSecretEncryptionService,
    EmailChangeService,
    PasswordResetService,
    EmailVerificationService,
    AuthenticationService,
    GoogleAuthenticationService,
    OtpAuthenticationService,
    ApiKeysService,
    RefreshTokenIdsStorage,
    AccessTokenGuard,
    ApiKeyGuard,
    PolicyHandlerStorage,
    EmailDomainPolicyHandler,
    {
      provide: APP_GUARD,
      useClass: AuthenticationGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
    {
      provide: APP_GUARD,
      useClass: PermissionsGuard,
    },
    {
      provide: APP_GUARD,
      useClass: PoliciesGuard,
    },
  ],
  exports: [HashingService],
})
export class IamModule {}
