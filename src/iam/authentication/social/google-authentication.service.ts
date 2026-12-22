import { ConflictException, Injectable, OnModuleInit, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OAuth2Client, type TokenPayload } from 'google-auth-library';

import { Prisma } from '../../../../generated/prisma/client';
import { PrismaService } from '../../../prisma/prisma.service';
import { AuthenticationService } from '../authentication.service';

@Injectable()
export class GoogleAuthenticationService implements OnModuleInit {
  private oauthClient: OAuth2Client;

  private clientId: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly authService: AuthenticationService,
    private readonly prisma: PrismaService,
  ) {}

  onModuleInit(): void {
    this.clientId = this.configService.getOrThrow<string>('GOOGLE_CLIENT_ID');

    this.oauthClient = new OAuth2Client(this.clientId);
  }

  async authenticate(token: string, tfaCode?: string) {
    let payload: TokenPayload | undefined;

    try {
      const loginTicket = await this.oauthClient.verifyIdToken({
        idToken: token,
        audience: this.clientId,
      });

      payload = loginTicket.getPayload();
    } catch {
      throw new UnauthorizedException('Invalid Google token');
    }

    if (!payload?.sub || !payload.email || !payload.email_verified) {
      throw new UnauthorizedException('Invalid Google account');
    }

    const googleId = payload.sub;
    const email = payload.email.trim().toLowerCase();

    const user = await this.prisma.user.findUnique({
      where: { googleId },
    });

    if (user) {
      await this.authService.verifySignInTfa(user, tfaCode);

      return this.authService.generateTokens(user);
    }

    const newUser = await this.prisma.user
      .create({
        data: {
          name: payload.name?.trim().slice(0, 100) ?? '',
          email,
          googleId,
          emailVerifiedAt: new Date(),
        },
      })
      .catch((error: unknown) => {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          throw new ConflictException('Account already exists');
        }

        throw error;
      });

    return this.authService.generateTokens(newUser);
  }
}
