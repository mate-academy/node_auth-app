import { CanActivate, ExecutionContext, Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';

import { PrismaService } from '../../../../prisma/prisma.service';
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
    private readonly prisma: PrismaService,
    @Inject(jwtConfig.KEY)
    private readonly jwtConfiguration: ConfigType<typeof jwtConfig>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const parts = request.headers.authorization?.split(' ');

    if (!parts || parts.length !== 2 || parts[0] !== 'Bearer' || !parts[1]) {
      throw new UnauthorizedException();
    }

    const payload = await this.verifyToken(parts[1]);

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: { authVersion: true },
    });

    if (!user || user.authVersion !== payload.authVersion) {
      throw new UnauthorizedException('Session has been revoked');
    }

    request[REQUEST_USER_KEY] = payload;

    return true;
  }

  private async verifyToken(token: string) {
    let payload: Record<string, unknown>;

    try {
      payload = await this.jwtService.verifyAsync<Record<string, unknown>>(token, {
        secret: this.jwtConfiguration.secret,
        audience: this.jwtConfiguration.audience,
        issuer: this.jwtConfiguration.issuer,
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired access token');
    }

    if (!isAccessTokenPayload(payload)) {
      throw new UnauthorizedException('Invalid access token payload');
    }

    return payload;
  }
}
