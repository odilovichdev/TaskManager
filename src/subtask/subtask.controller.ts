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
import { SubtaskService } from "./subtask.service";
import { CreateSubtaskDto } from "./dto/create-subtask.dto";
import { UpdateSubtaskDto } from "./dto/update-subtask.dto";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../common/guards/permissions.guard";
import { Permissions } from "../common/decorators/permissions.decorator";
import { CurrentUser } from "../common/decorators/current-user.decorator";

@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller()
export class SubtaskController {
  constructor(private readonly subtaskService: SubtaskService) {}

  @Get("tasks/:taskId/subtasks")
  @Permissions("task:read")
  findByTask(
    @Param("taskId") taskId: string,
    @CurrentUser("organizationId") organizationId: string,
  ) {
    return this.subtaskService.findByTask(taskId, organizationId);
  }

  @Post("tasks/:taskId/subtasks")
  @Permissions("subtask:create")
  create(
    @Param("taskId") taskId: string,
    @Body() dto: CreateSubtaskDto,
    @CurrentUser("organizationId") organizationId: string,
  ) {
    return this.subtaskService.create(dto, taskId, organizationId);
  }

  @Patch("subtasks/:id")
  @Permissions("subtask:update")
  update(
    @Param("id") id: string,
    @Body() dto: UpdateSubtaskDto,
    @CurrentUser("organizationId") organizationId: string,
  ) {
    return this.subtaskService.update(id, dto, organizationId);
  }

  @Delete("subtasks/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @Permissions("subtask:delete")
  remove(
    @Param("id") id: string,
    @CurrentUser("organizationId") organizationId: string,
  ) {
    return this.subtaskService.remove(id, organizationId);
  }
}
