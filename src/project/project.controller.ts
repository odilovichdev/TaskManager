import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import { ProjectService } from "./project.service";
import { CreateProjectDto } from "./dto/create-project.dto";
import { UpdateProjectDto } from "./dto/update-project.dto";
import { AddMemberDto } from "./dto/add-member.dto";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../common/guards/permissions.guard";
import { Permissions } from "../common/decorators/permissions.decorator";
import { CurrentUser } from "../common/decorators/current-user.decorator";

@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("projects")
export class ProjectController {
  constructor(private readonly projectService: ProjectService) {}

  /**
   * GET /api/projects
   * Returns all projects the current user is a member of within their organization.
   */
  @Get()
  findAll(@CurrentUser() user: any) {
    return this.projectService.findAll(user.organizationId, user.id);
  }

  /**
   * POST /api/projects
   * Creates a new project. Requires 'project:create' permission.
   */
  @Post()
  @Permissions("project:create")
  create(@Body() dto: CreateProjectDto, @CurrentUser() user: any) {
    return this.projectService.create(dto, user.id, user.organizationId);
  }

  /**
   * GET /api/projects/:id
   * Returns full details for a single project including members.
   */
  @Get(":id")
  findOne(@Param("id") id: string, @CurrentUser() user: any) {
    return this.projectService.findOne(id, user.organizationId);
  }

  /**
   * PATCH /api/projects/:id
   * Updates a project's fields. Requires 'project:update' permission.
   */
  @Patch(":id")
  @Permissions("project:update")
  update(
    @Param("id") id: string,
    @Body() dto: UpdateProjectDto,
    @CurrentUser() user: any,
  ) {
    return this.projectService.update(id, dto, user.organizationId);
  }

  /**
   * DELETE /api/projects/:id
   * Deletes a project. Requires 'project:delete' permission.
   */
  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @Permissions("project:delete")
  remove(@Param("id") id: string, @CurrentUser() user: any) {
    return this.projectService.remove(id, user.organizationId);
  }

  /**
   * POST /api/projects/:id/members
   * Adds a user as a project member. Requires 'project:update' permission.
   */
  @Post(":id/members")
  @Permissions("project:update")
  addMember(
    @Param("id") id: string,
    @Body() dto: AddMemberDto,
    @CurrentUser() user: any,
  ) {
    return this.projectService.addMember(id, dto.userId, user.organizationId);
  }

  /**
   * DELETE /api/projects/:id/members/:userId
   * Removes a user from a project. Requires 'project:update' permission.
   */
  @Delete(":id/members/:userId")
  @HttpCode(HttpStatus.NO_CONTENT)
  @Permissions("project:update")
  removeMember(
    @Param("id") id: string,
    @Param("userId") userId: string,
    @CurrentUser() user: any,
  ) {
    return this.projectService.removeMember(id, userId, user.organizationId);
  }
}
