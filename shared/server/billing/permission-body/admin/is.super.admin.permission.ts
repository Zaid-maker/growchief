import {
  Organization,
  Role,
  Subscription,
  UserOrganization,
} from '@prisma/client';
import { Request } from 'express';
import { Injectable } from '@nestjs/common';
import { PermissionBody } from '@growchief/shared-backend/billing/permission.body';

@Injectable()
export class IsSuperAdminPermission implements PermissionBody {
  async check(
    organization: Organization & {
      subscription?: Subscription;
      users: UserOrganization[];
    },
    req: Request,
  ): Promise<boolean> {
    // @ts-ignore
    return !!req.user.isSuperAdmin;
  }
}
