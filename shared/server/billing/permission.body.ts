import { SetMetadata } from '@nestjs/common';
import { Organization, Subscription, UserOrganization } from '@prisma/client';
import { Request } from 'express';

export interface PermissionBody {
  check(
    organization: Organization & {
      subscription?: Subscription;
      users: UserOrganization[];
    },
    body: Request,
  ): Promise<boolean>;
}

export type PermissionBodyInstance = new (...args: any[]) => PermissionBody;

export const PermissionBody = (...permissions: PermissionBodyInstance[]) => {
  return SetMetadata('permissionsBody', permissions);
};
