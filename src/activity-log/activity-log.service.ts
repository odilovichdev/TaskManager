import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

export type LogActivityInput = {
  /** Human-readable action key, e.g. 'task.status.changed' */
  action: string;
  /** Entity type: 'task', 'subtask', 'project', etc. */
  entityType: string;
  entityId: string;
  userId: string;
  taskId?: string;
  oldValue?: string;
  newValue?: string;
};

@Injectable()
export class ActivityLogService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Retrieve recent activity history for a task with user info.
   */
  async findByTask(taskId: string, limit = 20) {
    return this.prisma.activityLog.findMany({
      where: { taskId },
      include: {
        user: {
          select: { id: true, fullName: true, avatar: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    });
  }

  /**
   * Internal method: write an activity log entry.
   * Called by task/subtask/project services when state changes occur.
   */
  async log(data: LogActivityInput) {
    return this.prisma.activityLog.create({
      data: {
        action: data.action,
        entityType: data.entityType,
        entityId: data.entityId,
        userId: data.userId,
        taskId: data.taskId,
        oldValue: data.oldValue,
        newValue: data.newValue,
      },
    });
  }
}
