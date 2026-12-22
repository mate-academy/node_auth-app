import { ForbiddenException, Injectable } from '@nestjs/common';
import type { ActiveUserData } from '../../interfaces/active-user-data.interface';
import type { PolicyHandler } from './interfaces/policy-handler.interface';
import type { Policy } from './interfaces/policy.interface';
import { PolicyHandlerStorage } from './policy-handlers.storage';

export class EmailDomainPolicy implements Policy {
  readonly name = 'EmailDomain';

  constructor(public readonly domain: string) {}
}

@Injectable()
export class EmailDomainPolicyHandler implements PolicyHandler<EmailDomainPolicy> {
  constructor(policyHandlerStorage: PolicyHandlerStorage) {
    policyHandlerStorage.add(EmailDomainPolicy, this);
  }

  handle(policy: EmailDomainPolicy, user: ActiveUserData): Promise<void> {
    const emailDomain = user.email?.split('@')[1]?.toLowerCase();

    if (emailDomain !== policy.domain.toLowerCase()) {
      throw new ForbiddenException('Email domain is not allowed');
    }

    return Promise.resolve();
  }
}
