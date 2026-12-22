import { ForbiddenException, Injectable } from '@nestjs/common';
import type { CanActivate, ExecutionContext, Type } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { REQUEST_USER_KEY } from '../../../iam.module';
import type { ActiveUserData } from '../../../interfaces/active-user-data.interface';
import { POLICIES_KEY } from '../../decorators/policies.decorator';
import type { Policy } from '../../policies/interfaces/policy.interface';
import { PolicyHandlerStorage } from '../../policies/policy-handlers.storage';

@Injectable()
export class PoliciesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly policyHandlerStorage: PolicyHandlerStorage,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const policies = this.reflector.getAllAndOverride<Policy[]>(POLICIES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!policies || policies.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{
      [REQUEST_USER_KEY]?: ActiveUserData;
    }>();

    const user = request[REQUEST_USER_KEY];

    if (!user) {
      throw new ForbiddenException();
    }

    await Promise.all(
      policies.map((policy) => {
        const handler = this.policyHandlerStorage.get(policy.constructor as Type<Policy>);

        return handler.handle(policy, user);
      }),
    );

    return true;
  }
}
