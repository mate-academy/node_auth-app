import { Injectable } from '@nestjs/common';
import type { Type } from '@nestjs/common';
import type { PolicyHandler } from './interfaces/policy-handler.interface';
import type { Policy } from './interfaces/policy.interface';

@Injectable()
export class PolicyHandlerStorage {
  private readonly collection = new Map<Type<Policy>, PolicyHandler<Policy>>();

  add<T extends Policy>(policyClass: Type<T>, handler: PolicyHandler<T>): void {
    this.collection.set(policyClass, handler);
  }

  get<T extends Policy>(policyClass: Type<T>): PolicyHandler<T> {
    const handler = this.collection.get(policyClass);

    if (!handler) {
      throw new Error(`"${policyClass.name}" does not have an associated handler.`);
    }

    return handler as PolicyHandler<T>;
  }
}
