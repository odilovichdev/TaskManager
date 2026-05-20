import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from "@nestjs/common";
import { TaskStatus, Priority } from "@prisma/client";
import { TaskService } from "./task.service";
import { CreateTaskDto } from "./dto/create-task.dto";
import { UpdateTaskDto } from "./dto/update-task.dto";
import { UpdateStatusDto } from "./dto/update-status.dto";
import { AssignTaskDto } from "./dto/assign-task.dto";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../common/guards/permissions.guard";
import { Permissions } from "../common/decorators/permissions.decorator";
import { CurrentUser } from "../common/decorators/current-user.decorator";

@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller()
export class TaskController {
  constructor(private readonly taskService: TaskService) {}

  @Get("projects/:projectId/tasks")
  @Permissions("task:read")
  findByProject(
    @Param("projectId") projectId: string,
    @CurrentUser("organizationId") organizationId: string,
    @Query("status") status?: TaskStatus,
    @Query("priority") priority?: Priority,
    @Query("assigneeId") assigneeId?: string,
  ) {
    return this.taskService.findByProject(projectId, organizationId, {
      status,
      priority,
      assigneeId,
    });
  }

  @Post("projects/:projectId/tasks")
  @Permissions("task:create")
  create(
    @Param("projectId") projectId: string,
    @Body() dto: CreateTaskDto,
    @CurrentUser() user: any,
  ) {
    return this.taskService.create(dto, user.id, projectId, user.organizationId);
  }

  @Get("tasks/:id")
  @Permissions("task:read")
  findOne(
    @Param("id") id: string,
    @CurrentUser("organizationId") organizationId: string,
  ) {
    return this.taskService.findOne(id, organizationId);
  }

  @Patch("tasks/:id")
  @Permissions("task:update")
  update(
    @Param("id") id: string,
    @Body() dto: UpdateTaskDto,
    @CurrentUser("organizationId") organizationId: string,
  ) {
    return this.taskService.update(id, dto, organizationId);
  }

  @Delete("tasks/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @Permissions("task:delete")
  remove(
    @Param("id") id: string,
    @CurrentUser("organizationId") organizationId: string,
  ) {
    return this.taskService.remove(id, organizationId);
  }

  @Patch("tasks/:id/status")
  @Permissions("task:update")
  updateStatus(
    @Param("id") id: string,
    @Body() dto: UpdateStatusDto,
    @CurrentUser() user: any,
  ) {
    return this.taskService.updateStatus(id, dto.status, user.id, user.organizationId);
  }

  @Patch("tasks/:id/assign")
  @Permissions("task:assign")
  assign(
    @Param("id") id: string,
    @Body() dto: AssignTaskDto,
    @CurrentUser() user: any,
  ) {
    return this.taskService.assign(id, dto.assigneeId, user.id, user.organizationId);
  }
}
