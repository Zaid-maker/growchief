import { CreateTeamPermission } from '@growchief/shared-backend/billing/permissions/create.team.permission';
import { Injectable, OnModuleInit } from '@nestjs/common';
import {
  PermissionClass,
  PermissionInterface,
} from '@growchief/shared-backend/billing/permission.interface';
import { ModuleRef } from '@nestjs/core';

export const permissionsList = [
  CreateTeamPermission,
] satisfies PermissionClass[] as PermissionClass[];

@Injectable()
export class PermissionList implements OnModuleInit {
  list: PermissionInterface[] = [];
  constructor(private _moduleRef: ModuleRef) {}
  onModuleInit() {
    this.list = permissionsList.map((permission) => {
      return this._moduleRef.get<PermissionInterface>(permission, {
        strict: false,
      });
    });
  }
}
