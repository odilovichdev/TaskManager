import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
} from "@nestjs/common";
import { RoleService } from "./role.service";
import { CreateRoleDto } from "./dto/create-role.dto";
import { UpdateRoleDto } from "./dto/update-role.dto";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../common/guards/permissions.guard";
import {
  Permissions,
  RequireAnyPermission,
} from "../common/decorators/permissions.decorator";
import { CurrentUser } from "../common/decorators/current-user.decorator";

@Controller("roles")
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class RoleController {
  constructor(private readonly roleService: RoleService) {}

  /**
   * Listing roles is needed by anyone who can manage users — they need
   * the role list to populate dropdowns. Reading role NAMES is not sensitive;
   * the sensitive part (creating/editing roles) still requires `role:*`.
   */
  @Get()
  @RequireAnyPermission(
    "role:read",
    "user:read",
    "user:create",
    "user:update",
  )
  findAll(@CurrentUser("organizationId") organizationId: string) {
    return this.roleService.findAll(organizationId);
  }

  @Get(":id")
  @Permissions("role:read")
  findOne(
    @Param("id") id: string,
    @CurrentUser("organizationId") organizationId: string,
  ) {
    return this.roleService.findOne(id, organizationId);
  }

  @Post()
  @Permissions("role:create")
  create(
    @Body() dto: CreateRoleDto,
    @CurrentUser("organizationId") organizationId: string,
  ) {
    return this.roleService.create(dto, organizationId);
  }

  @Patch(":id")
  @Permissions("role:update")
  update(
    @Param("id") id: string,
    @Body() dto: UpdateRoleDto,
    @CurrentUser("organizationId") organizationId: string,
  ) {
    return this.roleService.update(id, dto, organizationId);
  }

  @Delete(":id")
  @Permissions("role:delete")
  remove(
    @Param("id") id: string,
    @CurrentUser("organizationId") organizationId: string,
  ) {
    return this.roleService.remove(id, organizationId);
  }
}
