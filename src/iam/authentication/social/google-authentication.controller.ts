import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';

import { AUTH_RATE_LIMITS } from '../auth-rate-limits';
import { Auth } from '../decorators/auth.decorator';
import { GoogleTokenDto } from '../dto/google-token/google-token.dto';
import { AuthType } from '../enums/auth-type.enum';
import { GoogleAuthenticationService } from './google-authentication.service';

@Auth(AuthType.None)
@Controller('authentication/google')
export class GoogleAuthenticationController {
  constructor(private readonly googleAuthService: GoogleAuthenticationService) {}

  @Throttle(AUTH_RATE_LIMITS.signIn)
  @HttpCode(HttpStatus.OK)
  @Post()
  authenticate(@Body() dto: GoogleTokenDto) {
    return this.googleAuthService.authenticate(dto.token, dto.tfaCode);
  }
}
