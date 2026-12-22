import { Role } from '../../../generated/prisma/enums';
import { PermissionType } from '../authorization/permission.type';

export interface ActiveUserData {
  /**
   * The "subject" of the token. The value of this property is the user ID
   * that granted this token.
   */
  sub: string;

  /**
   * The subject's (user) email.
   */
  email: string | null;
  phone: string | null;
  role: Role;
  permissions: PermissionType[];
}
