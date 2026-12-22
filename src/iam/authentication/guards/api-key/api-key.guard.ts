import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { PrismaService } from '../../../../prisma/prisma.service';
import { ApiKeysService } from '../../api-keys.service';
import { REQUEST_USER_KEY } from '../../../iam.module';
import { isUUID } from 'class-validator';
import { Permission, type PermissionType } from '../../../authorization/permission.type';
import { ActiveUserData } from '../../../interfaces';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(
    private readonly apiKeysService: ApiKeysService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<
      Request & {
        [REQUEST_USER_KEY]?: ActiveUserData;
      }
    >();

    const apiKey = this.extractKeyFromHeader(request);

    if (!apiKey) {
      throw new UnauthorizedException();
    }

    const id = this.apiKeysService.extractIdFromApiKey(apiKey);

    if (!isUUID(id)) {
      throw new UnauthorizedException('Invalid API key');
    }

    const apiKeyEntity = await this.prisma.apiKey.findUnique({
      where: { id },
      include: { user: true },
    });

    if (!apiKeyEntity) {
      throw new UnauthorizedException();
    }

    const isValid = await this.apiKeysService.validate(apiKey, apiKeyEntity.keyHash);

    if (!isValid) {
      throw new UnauthorizedException();
    }

    const { user } = apiKeyEntity;

    const permissions = user.permissions.filter((permission): permission is PermissionType =>
      Object.values(Permission).some((value) => value === permission),
    );

    request[REQUEST_USER_KEY] = {
      sub: user.id,
      email: user.email,
      phone: user.phone,
      role: user.role,
      permissions,
    };

    return true;
  }

  private extractKeyFromHeader(request: Request): string | undefined {
    const [type, key] = request.headers.authorization?.split(' ') ?? [];

    return type === 'ApiKey' ? key : undefined;
  }
}
