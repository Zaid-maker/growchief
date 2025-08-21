import { Organization, Role } from '@prisma/client';
import { Injectable } from '@nestjs/common';
import {
  Definition,
  PermissionInterface,
} from '@growchief/shared-backend/billing/permission.interface';
import { identifier } from '@growchief/shared-both/billing/billing.plans';

@Injectable()
export class CreateTeamPermission implements PermissionInterface {
  identifier = 'create_team';
  level = [Role.SUPERADMIN, Role.ADMIN];
  definitions: Definition[] = [
    {
      identifier: identifier.normal,
      enabled: false,
      total: 0,
    },
    {
      identifier: identifier.team,
      enabled: true,
      total: 10000,
    },
    {
      identifier: identifier.ultra,
      enabled: true,
      total: 10000,
    },
  ];

  permissionDescription = 'Create team permission';
  permissionName = 'Create team permission';

  async check(
    organization: Organization,
    definition: Definition,
  ): Promise<true | { downgrade: string; denied: string }> {
    return true;
  }
}
