import type { ActiveUserData } from '../../../interfaces/active-user-data.interface';
import type { Policy } from './policy.interface';

export interface PolicyHandler<T extends Policy> {
  handle(policy: T, user: ActiveUserData): Promise<void>;
}
