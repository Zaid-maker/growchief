import { Body, Controller, Delete, Get, Post } from '@nestjs/common';
import { Permission } from '@growchief/shared-backend/billing/permission.interface';
import { CreateTeamPermission } from '@growchief/shared-backend/billing/permissions/create.team.permission';
import { OrganizationService } from '@growchief/shared-backend/database/organizations/organization.service';
import type { Organization } from '@prisma/client';
import { PermissionBody } from '@growchief/shared-backend/billing/permission.body';
import { InviteMemberPermission } from '@growchief/shared-backend/billing/permission-body/teams/invite.member.permission';
import { DeleteMemberPermission } from '@growchief/shared-backend/billing/permission-body/teams/delete.member.permission';
import { GetOrganizationFromRequest } from '@growchief/backend/services/auth/org.from.request';
import { InviteDto } from '@growchief/shared-both/dto/team/invite.dto';
import { DeleteDto } from '@growchief/shared-both/dto/team/delete.dto';

@Permission(CreateTeamPermission)
@Controller('/teams')
export class TeamController {
  constructor(private _organizationService: OrganizationService) {}
  @Get('/list')
  async getList(@GetOrganizationFromRequest() organization: Organization) {
    const invites = await this._organizationService.listInvitesPerOrganization(
      organization.id,
    );
    const users = await this._organizationService.listUsersPerOrganization(
      organization.id,
    );
    return {
      users,
      invites,
    };
  }

  @Post('/invite')
  @PermissionBody(InviteMemberPermission)
  inviteMember(
    @GetOrganizationFromRequest() organization: Organization,
    @Body() body: InviteDto,
  ) {
    return this._organizationService.inviteMember(
      organization.id,
      body.email,
      body.role,
    );
  }

  @Delete('/')
  @PermissionBody(DeleteMemberPermission)
  deleteInviteAndMember(
    @Body() body: DeleteDto,
    @GetOrganizationFromRequest() organization: Organization,
  ) {
    return this._organizationService.deleteMember(organization.id, body.email);
  }
}
