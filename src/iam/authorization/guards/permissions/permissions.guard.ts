import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { REQUEST_USER_KEY } from '../../../iam.module';
import type { ActiveUserData } from '../../../interfaces/active-user-data.interface';
import { PERMISSIONS_KEY } from '../../decorators/permissions.decorator';
import type { PermissionType } from '../../permission.type';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const permissions = this.reflector.getAllAndOverride<PermissionType[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!permissions) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{
      [REQUEST_USER_KEY]?: ActiveUserData;
    }>();

    const user = request[REQUEST_USER_KEY];

    return permissions.every((permission) => user?.permissions?.includes(permission) === true);
  }
}
