import { Injectable, OnModuleInit } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';
import {
  PermissionBody,
  PermissionBodyInstance,
} from '@growchief/shared-backend/billing/permission.body';
import { InviteMemberPermission } from '@growchief/shared-backend/billing/permission-body/teams/invite.member.permission';
import { DeleteMemberPermission } from '@growchief/shared-backend/billing/permission-body/teams/delete.member.permission';
import { IsSuperAdminPermission } from '@growchief/shared-backend/billing/permission-body/admin/is.super.admin.permission';

export const permissionsBodyList = [
  InviteMemberPermission,
  DeleteMemberPermission,
  IsSuperAdminPermission,
] satisfies PermissionBodyInstance[] as PermissionBodyInstance[];

@Injectable()
export class PermissionBodyList implements OnModuleInit {
  list: PermissionBody[] = [];
  constructor(private _moduleRef: ModuleRef) {}
  onModuleInit() {
    this.list = permissionsBodyList.map((permission) => {
      return this._moduleRef.get<PermissionBody>(permission, {
        strict: false,
      });
    });
  }
}
