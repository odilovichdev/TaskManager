import { ForbiddenException, Injectable, NotFoundException, Optional } from "@nestjs/common";
import { TaskStatus } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { BaseService } from "../common/base.service";
import { AppGateway } from "../gateway/app.gateway";
import { CreateTaskDto } from "./dto/create-task.dto";
import { UpdateTaskDto } from "./dto/update-task.dto";

@Injectable()
export class TaskService extends BaseService {
  constructor(
    prisma: PrismaService,
    @Optional() private readonly gateway: AppGateway,
  ) {
    super(prisma);
  }

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------

  /**
   * Loads a task scoped to the caller's organization.
   * Throws NotFoundException if the task doesn't exist OR belongs to another org —
   * we use the same error to avoid leaking task IDs across tenants.
   */
  private async getTaskScoped(taskId: string, organizationId: string) {
    const task = await this.prisma.task.findFirst({
      where: { id: taskId, project: { organizationId } },
      select: { id: true, projectId: true, title: true, assigneeId: true, status: true },
    });
    if (!task) throw new NotFoundException(`Task #${taskId} not found`);
    return task;
  }

  private async assertProjectInOrg(projectId: string, organizationId: string) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, organizationId },
      select: { id: true },
    });
    if (!project) throw new NotFoundException(`Project #${projectId} not found`);
  }

  private emitToProject(projectId: string, event: string, data: unknown) {
    if (this.gateway) {
      this.gateway.emitToProject(projectId, event, data);
    }
  }

  // ---------------------------------------------------------------------------
  // Queries
  // ---------------------------------------------------------------------------

  async findByProject(
    projectId: string,
    organizationId: string,
    filters?: {
      status?: TaskStatus;
      priority?: string;
      assigneeId?: string;
    },
  ) {
    await this.assertProjectInOrg(projectId, organizationId);

    return this.prisma.task.findMany({
      where: {
        projectId,
        ...(filters?.status && { status: filters.status }),
        ...(filters?.priority && { priority: filters.priority as any }),
        ...(filters?.assigneeId && { assigneeId: filters.assigneeId }),
      },
      include: {
        assignee: { select: { id: true, fullName: true, avatar: true } },
        creator: { select: { id: true, fullName: true } },
        labels: { include: { label: true } },
        _count: { select: { subtasks: true } },
      },
      orderBy: [{ order: "asc" }, { createdAt: "desc" }],
    });
  }

  async findOne(id: string, organizationId: string) {
    const task = await this.prisma.task.findFirst({
      where: { id, project: { organizationId } },
      include: {
        subtasks: {
          include: {
            assignee: { select: { id: true, fullName: true, avatar: true } },
          },
          orderBy: { createdAt: "asc" },
        },
        comments: {
          include: {
            author: { select: { id: true, fullName: true, avatar: true } },
          },
          orderBy: { createdAt: "desc" },
        },
        attachments: {
          include: { uploadedBy: { select: { id: true, fullName: true } } },
          orderBy: { createdAt: "desc" },
        },
        labels: { include: { label: true } },
        activityLogs: {
          include: {
            user: { select: { id: true, fullName: true, avatar: true } },
          },
          orderBy: { createdAt: "desc" },
        },
        assignee: { select: { id: true, fullName: true, avatar: true } },
        creator: { select: { id: true, fullName: true } },
      },
    });

    if (!task) {
      throw new NotFoundException(`Task #${id} not found`);
    }

    return task;
  }

  // ---------------------------------------------------------------------------
  // Mutations
  // ---------------------------------------------------------------------------

  async create(
    dto: CreateTaskDto,
    creatorId: string,
    projectId: string,
    organizationId: string,
  ) {
    await this.assertProjectInOrg(projectId, organizationId);

    const { labelIds, deadline, ...rest } = dto;

    const task = await this.prisma.task.create({
      data: {
        ...rest,
        deadline: deadline ? new Date(deadline) : undefined,
        projectId,
        creatorId,
        ...(labelIds?.length && {
          labels: { create: labelIds.map((labelId) => ({ labelId })) },
        }),
      },
      include: {
        assignee: { select: { id: true, fullName: true, avatar: true } },
        creator: { select: { id: true, fullName: true } },
        labels: { include: { label: true } },
      },
    });

    await this.prisma.activityLog.create({
      data: {
        taskId: task.id,
        userId: creatorId,
        entityType: "task",
        entityId: task.id,
        action: "CREATED",
        newValue: task.title,
      },
    });

    this.emitToProject(projectId, "task:created", task);
    return task;
  }

  async update(id: string, dto: UpdateTaskDto, organizationId: string) {
    const existing = await this.getTaskScoped(id, organizationId);
    const { labelIds, deadline, ...rest } = dto;

    const task = await this.prisma.task.update({
      where: { id },
      data: {
        ...rest,
        ...(deadline !== undefined && {
          deadline: deadline ? new Date(deadline) : null,
        }),
        ...(labelIds !== undefined && {
          labels: {
            deleteMany: {},
            create: labelIds.map((labelId) => ({ labelId })),
          },
        }),
      },
      include: {
        assignee: { select: { id: true, fullName: true, avatar: true } },
        labels: { include: { label: true } },
      },
    });

    this.emitToProject(existing.projectId, "task:updated", task);
    return task;
  }

  async remove(id: string, organizationId: string) {
    const existing = await this.getTaskScoped(id, organizationId);
    const task = await this.prisma.task.delete({ where: { id } });

    this.emitToProject(existing.projectId, "task:deleted", { id });
    return task;
  }

  async updateStatus(
    id: string,
    status: TaskStatus,
    userId: string,
    organizationId: string,
  ) {
    const existing = await this.getTaskScoped(id, organizationId);

    const task = await this.prisma.task.update({
      where: { id },
      data: { status },
    });

    await this.prisma.activityLog.create({
      data: {
        taskId: id,
        userId,
        entityType: "task",
        entityId: id,
        action: "STATUS_CHANGED",
        oldValue: existing.status,
        newValue: status,
      },
    });

    this.emitToProject(existing.projectId, "task:status", {
      id,
      status,
      oldStatus: existing.status,
    });

    return task;
  }

  async assign(
    id: string,
    assigneeId: string,
    userId: string,
    organizationId: string,
  ) {
    const existing = await this.getTaskScoped(id, organizationId);

    // Verify the assignee belongs to the same organization
    const assignee = await this.prisma.user.findFirst({
      where: { id: assigneeId, organizationId, isActive: true },
      select: { id: true },
    });

    if (!assignee) {
      throw new ForbiddenException(
        "Cannot assign task to a user from another organization",
      );
    }

    const task = await this.prisma.task.update({
      where: { id },
      data: { assigneeId },
      include: {
        assignee: { select: { id: true, fullName: true, avatar: true } },
      },
    });

    if (assigneeId !== userId) {
      await this.prisma.notification.create({
        data: {
          userId: assigneeId,
          type: "TASK_ASSIGNED",
          message: `You have been assigned to task: ${existing.title}`,
          link: `/projects/${existing.projectId}/tasks/${id}`,
        },
      });

      this.gateway?.emitToUser(assigneeId, "notification:new", {
        type: "TASK_ASSIGNED",
        message: `You have been assigned to task: ${existing.title}`,
        taskId: id,
      });
    }

    this.emitToProject(existing.projectId, "task:updated", task);
    return task;
  }
}
