import { Injectable, NotFoundException, Optional } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { BaseService } from "../common/base.service";
import { AppGateway } from "../gateway/app.gateway";
import { CreateSubtaskDto } from "./dto/create-subtask.dto";
import { UpdateSubtaskDto } from "./dto/update-subtask.dto";

@Injectable()
export class SubtaskService extends BaseService {
  constructor(
    prisma: PrismaService,
    @Optional() private readonly gateway: AppGateway,
  ) {
    super(prisma);
  }

  // ---------------------------------------------------------------------------
  // Helpers — all return projectId scoped to the caller's organization
  // ---------------------------------------------------------------------------

  private async assertTaskInOrg(taskId: string, organizationId: string) {
    const task = await this.prisma.task.findFirst({
      where: { id: taskId, project: { organizationId } },
      select: { projectId: true },
    });
    if (!task) throw new NotFoundException(`Task #${taskId} not found`);
    return task.projectId;
  }

  private async assertSubtaskInOrg(subtaskId: string, organizationId: string) {
    const subtask = await this.prisma.subtask.findFirst({
      where: { id: subtaskId, task: { project: { organizationId } } },
      select: { task: { select: { projectId: true } } },
    });
    if (!subtask) throw new NotFoundException(`Subtask #${subtaskId} not found`);
    return subtask.task.projectId;
  }

  private emitToProject(projectId: string, event: string, data: unknown) {
    if (this.gateway) {
      this.gateway.emitToProject(projectId, event, data);
    }
  }

  // ---------------------------------------------------------------------------
  // Queries
  // ---------------------------------------------------------------------------

  async findByTask(taskId: string, organizationId: string) {
    await this.assertTaskInOrg(taskId, organizationId);
    return this.prisma.subtask.findMany({
      where: { taskId },
      include: {
        assignee: { select: { id: true, fullName: true, avatar: true } },
      },
      orderBy: { createdAt: "asc" },
    });
  }

  // ---------------------------------------------------------------------------
  // Mutations
  // ---------------------------------------------------------------------------

  async create(dto: CreateSubtaskDto, taskId: string, organizationId: string) {
    const projectId = await this.assertTaskInOrg(taskId, organizationId);

    const subtask = await this.prisma.subtask.create({
      data: {
        title: dto.title,
        status: dto.status,
        priority: dto.priority,
        deadline: dto.deadline ? new Date(dto.deadline) : undefined,
        assigneeId: dto.assigneeId,
        taskId,
      },
      include: {
        assignee: { select: { id: true, fullName: true, avatar: true } },
      },
    });

    this.emitToProject(projectId, "subtask:updated", {
      action: "created",
      subtask,
    });

    return subtask;
  }

  async update(id: string, dto: UpdateSubtaskDto, organizationId: string) {
    const projectId = await this.assertSubtaskInOrg(id, organizationId);

    const subtask = await this.prisma.subtask.update({
      where: { id },
      data: {
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.status !== undefined && { status: dto.status }),
        ...(dto.priority !== undefined && { priority: dto.priority }),
        ...(dto.deadline !== undefined && {
          deadline: dto.deadline ? new Date(dto.deadline) : null,
        }),
        ...(dto.assigneeId !== undefined && { assigneeId: dto.assigneeId }),
      },
      include: {
        assignee: { select: { id: true, fullName: true, avatar: true } },
      },
    });

    this.emitToProject(projectId, "subtask:updated", {
      action: "updated",
      subtask,
    });

    return subtask;
  }

  async remove(id: string, organizationId: string) {
    const projectId = await this.assertSubtaskInOrg(id, organizationId);

    const subtask = await this.prisma.subtask.delete({ where: { id } });

    this.emitToProject(projectId, "subtask:updated", {
      action: "deleted",
      subtaskId: id,
    });

    return subtask;
  }
}
