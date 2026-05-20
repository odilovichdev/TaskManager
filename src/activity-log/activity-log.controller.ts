import { Controller, Get, Param, Query, UseGuards } from "@nestjs/common";
import { ActivityLogService } from "./activity-log.service";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";

@Controller("tasks")
@UseGuards(JwtAuthGuard)
export class ActivityLogController {
  constructor(private readonly activityLogService: ActivityLogService) {}

  /**
   * GET /api/tasks/:taskId/activity?limit=20
   * Returns recent activity log entries for a task.
   */
  @Get(":taskId/activity")
  findByTask(
    @Param("taskId") taskId: string,
    @Query("limit") limit?: string,
  ) {
    return this.activityLogService.findByTask(
      taskId,
      limit ? parseInt(limit) : 20,
    );
  }
}
