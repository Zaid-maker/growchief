import {
  Organization,
  Role,
  Subscription,
  UserOrganization,
} from '@prisma/client';
import { Request } from 'express';
import { Injectable } from '@nestjs/common';
import { PermissionBody } from '@growchief/shared-backend/billing/permission.body';
import { UsersService } from '@growchief/shared-backend/database/users/users.service';

const rolePower = { [Role.USER]: 1, [Role.ADMIN]: 2, [Role.SUPERADMIN]: 3 };

@Injectable()
export class DeleteMemberPermission implements PermissionBody {
  constructor(private _userService: UsersService) {}
  async check(
    organization: Organization & {
      subscription?: Subscription;
      users: UserOrganization[];
    },
    req: Request,
  ): Promise<boolean> {
    const getUser = await this._userService.getUserRole(
      organization.id,
      req.body.email,
    );

    if (organization.users[0].id === getUser?.id) {
      return false;
    }

    const invite = await this._userService.getInviteByEmail(
      organization.id,
      req.body.email,
    );

    if (invite) {
      const inviteRole = rolePower[invite.role];

      if (inviteRole > rolePower[organization.users[0].role]) {
        return false;
      }

      return true;
    }

    const userLevel = rolePower[getUser?.role!];
    const meLevel = rolePower[organization.users[0].role];

    if (userLevel > meLevel) {
      return false;
    }

    return true;
  }
}
