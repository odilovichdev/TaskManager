import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Optional,
} from "@nestjs/common";
import { NotificationType } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { AppGateway } from "../gateway/app.gateway";
import { CreateCommentDto } from "./dto/create-comment.dto";
import { UpdateCommentDto } from "./dto/update-comment.dto";

@Injectable()
export class CommentService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly gateway: AppGateway,
  ) {}

  /**
   * Verifies the task exists and belongs to the given organization.
   * Throws NotFoundException for both missing and cross-org tasks (no info leak).
   */
  private async assertTaskInOrg(taskId: string, organizationId: string) {
    const task = await this.prisma.task.findFirst({
      where: { id: taskId, project: { organizationId } },
      select: {
        id: true,
        projectId: true,
        assigneeId: true,
        creatorId: true,
        title: true,
      },
    });
    if (!task) throw new NotFoundException("Task not found");
    return task;
  }

  async findByTask(taskId: string, organizationId: string) {
    await this.assertTaskInOrg(taskId, organizationId);

    return this.prisma.comment.findMany({
      where: { taskId },
      include: {
        author: { select: { id: true, fullName: true, avatar: true } },
      },
      orderBy: { createdAt: "asc" },
    });
  }

  async create(
    dto: CreateCommentDto,
    taskId: string,
    authorId: string,
    organizationId: string,
  ) {
    const task = await this.assertTaskInOrg(taskId, organizationId);

    const comment = await this.prisma.comment.create({
      data: { content: dto.content, taskId, authorId },
      include: {
        author: { select: { id: true, fullName: true, avatar: true } },
      },
    });

    this.gateway?.emitToProject(task.projectId, "comment:created", {
      comment,
      taskId,
    });

    // Notify assignee + creator (excluding the commenter, avoiding duplicates)
    const author = await this.prisma.user.findUnique({
      where: { id: authorId },
      select: { fullName: true },
    });

    const message = `${author?.fullName ?? "Someone"} commented on task "${task.title}"`;
    const notifyUserIds = [...new Set([task.assigneeId, task.creatorId])]
      .filter((id): id is string => !!id && id !== authorId);

    for (const userId of notifyUserIds) {
      await this.prisma.notification.create({
        data: {
          userId,
          type: NotificationType.TASK_COMMENTED,
          message,
          link: `/projects/${task.projectId}/tasks/${taskId}`,
        },
      });

      this.gateway?.emitToUser(userId, "notification:new", {
        type: NotificationType.TASK_COMMENTED,
        message,
        taskId,
      });
    }

    return comment;
  }

  async update(
    id: string,
    dto: UpdateCommentDto,
    userId: string,
    organizationId: string,
  ) {
    const comment = await this.prisma.comment.findFirst({
      where: { id, task: { project: { organizationId } } },
    });

    if (!comment) {
      throw new NotFoundException("Comment not found");
    }

    if (comment.authorId !== userId) {
      throw new ForbiddenException("Only the author can edit this comment");
    }

    return this.prisma.comment.update({
      where: { id },
      data: { content: dto.content },
      include: {
        author: { select: { id: true, fullName: true, avatar: true } },
      },
    });
  }

  /**
   * Delete a comment. Allowed for the author, or for users with comment:delete
   * permission (org admins/moderators).
   */
  async remove(id: string, userId: string, organizationId: string) {
    const comment = await this.prisma.comment.findFirst({
      where: { id, task: { project: { organizationId } } },
      select: { id: true, authorId: true },
    });

    if (!comment) {
      throw new NotFoundException("Comment not found");
    }

    // Note: PermissionsGuard already enforces comment:delete at controller.
    // Here we additionally guarantee org-isolation via the where clause above.
    await this.prisma.comment.delete({ where: { id } });
    return { message: "Comment deleted" };
  }
}
