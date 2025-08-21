import {
  Organization,
  Role,
  Subscription,
  UserOrganization,
} from '@prisma/client';
import { Request } from 'express';
import { Injectable } from '@nestjs/common';
import { PermissionBody } from '@growchief/shared-backend/billing/permission.body';

const rolePower = { [Role.USER]: 1, [Role.ADMIN]: 2, [Role.SUPERADMIN]: 3 };

@Injectable()
export class InviteMemberPermission implements PermissionBody {
  async check(
    organization: Organization & {
      subscription?: Subscription;
      users: UserOrganization[];
    },
    req: Request,
  ): Promise<boolean> {
    if (
      rolePower[organization.users[0].role] <
      rolePower[req.body.role as 'USER' | 'ADMIN' | 'SUPERADMIN']
    ) {
      return false;
    }

    return true;
  }
}
