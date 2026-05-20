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
import { CommentService } from "./comment.service";
import { CreateCommentDto } from "./dto/create-comment.dto";
import { UpdateCommentDto } from "./dto/update-comment.dto";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../common/guards/permissions.guard";
import { Permissions } from "../common/decorators/permissions.decorator";
import { CurrentUser } from "../common/decorators/current-user.decorator";

@Controller()
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class CommentController {
  constructor(private readonly commentService: CommentService) {}

  @Get("tasks/:taskId/comments")
  @Permissions("comment:create")
  findByTask(
    @Param("taskId") taskId: string,
    @CurrentUser("organizationId") organizationId: string,
  ) {
    return this.commentService.findByTask(taskId, organizationId);
  }

  @Post("tasks/:taskId/comments")
  @Permissions("comment:create")
  create(
    @Param("taskId") taskId: string,
    @Body() dto: CreateCommentDto,
    @CurrentUser() user: any,
  ) {
    return this.commentService.create(dto, taskId, user.id, user.organizationId);
  }

  /**
   * PATCH /api/comments/:id — Author-only update (enforced in service).
   */
  @Patch("comments/:id")
  @Permissions("comment:update")
  update(
    @Param("id") id: string,
    @Body() dto: UpdateCommentDto,
    @CurrentUser() user: any,
  ) {
    return this.commentService.update(id, dto, user.id, user.organizationId);
  }

  @Delete("comments/:id")
  @Permissions("comment:delete")
  remove(@Param("id") id: string, @CurrentUser() user: any) {
    return this.commentService.remove(id, user.id, user.organizationId);
  }
}
