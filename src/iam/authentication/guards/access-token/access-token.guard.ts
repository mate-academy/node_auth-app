import { CanActivate, ExecutionContext, Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';

import jwtConfig from '../../../config/jwt.config';
import { REQUEST_USER_KEY } from '../../../iam.module';
import { ActiveUserData } from '../../../interfaces';
import { isAccessTokenPayload } from '../../../interfaces/token-payload';

type AuthenticatedRequest = Request & {
  [REQUEST_USER_KEY]?: ActiveUserData;
};

@Injectable()
export class AccessTokenGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    @Inject(jwtConfig.KEY)
    private readonly jwtConfiguration: ConfigType<typeof jwtConfig>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    const authorization = request.headers.authorization;
    const parts = authorization?.split(' ');

    if (!parts || parts.length !== 2 || parts[0] !== 'Bearer' || !parts[1]) {
      throw new UnauthorizedException();
    }

    try {
      const payload = await this.jwtService.verifyAsync<Record<string, unknown>>(parts[1], {
        secret: this.jwtConfiguration.secret,
        audience: this.jwtConfiguration.audience,
        issuer: this.jwtConfiguration.issuer,
      });

      if (!isAccessTokenPayload(payload)) {
        throw new UnauthorizedException();
      }

      request[REQUEST_USER_KEY] = payload;

      return true;
    } catch {
      throw new UnauthorizedException('Invalid or expired access token');
    }
  }
}
