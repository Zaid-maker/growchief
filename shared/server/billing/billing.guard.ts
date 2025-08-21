import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PermissionClass } from '@growchief/shared-backend/billing/permission.interface';
import { Organization, Subscription, UserOrganization } from '@prisma/client';
import { identifier } from '@growchief/shared-both/billing/billing.plans';
import { PermissionException } from '@growchief/shared-backend/billing/permission.exception';
import { PermissionList } from '@growchief/shared-backend/billing/permissions.list';
import { PermissionBody } from '@growchief/shared-backend/billing/permission.body';
import { PermissionBodyList } from '@growchief/shared-backend/billing/permission.body.list';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private _permissionList: PermissionList,
    private _permissionBodyList: PermissionBodyList,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    if (request?.user?.isSuperAdmin) {
      return true;
    }

    const permissions =
      this.reflector.get<PermissionClass[] | undefined>(
        'permissions',
        context.getHandler(),
      ) ||
      this.reflector.get<PermissionClass[] | undefined>(
        'permissions',
        context.getClass(),
      );

    const permissionBody =
      this.reflector.get<PermissionBody[] | undefined>(
        'permissionsBody',
        context.getHandler(),
      ) ||
      this.reflector.get<PermissionBody[] | undefined>(
        'permissionsBody',
        context.getClass(),
      );

    if (
      (!permissions || !permissions?.length) &&
      (!permissionBody || !permissionBody?.length)
    ) {
      return true;
    }

    const organization: Organization & {
      subscription: Subscription;
      users: UserOrganization[];
    } = request?.org;

    const { role } = organization.users[0];

    const subscription: Subscription = organization?.subscription;
    if (!subscription) {
      return false;
    }

    const currentPackage: identifier = subscription.identifier as identifier;

    if (permissions?.length) {
      for (const provider of this._permissionList.list) {
        const possiblePackages = provider.definitions
          .filter((p) => p.enabled)
          .map((p) => p.identifier);

        // there is no matching packages, not even need to check for the permissions
        if (
          possiblePackages.indexOf(currentPackage) === -1 ||
          provider.level.indexOf(role) === -1
        ) {
          return false;
        }

        const findDefinition = provider.definitions.find(
          (p) => p.identifier === currentPackage,
        )!;
        const check = await provider.check(organization, findDefinition);
        if (typeof check === 'object') {
          throw new PermissionException(check.denied);
        }
      }
    }

    if (permissionBody?.length) {
      const filterList = permissionBody.map((p) =>
        this._permissionBodyList.list.find((b) => {
          // @ts-ignore
          return b instanceof p;
        }),
      );

      for (const provider of filterList) {
        const value = await provider?.check(organization, request)!;
        if (!value) {
          return false;
        }
      }
    }

    return true;
  }
}
