import {
  Controller,
  Get,
  Patch,
  Param,
  Query,
  UseGuards,
} from "@nestjs/common";
import { NotificationService } from "./notification.service";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { CurrentUser } from "../common/decorators/current-user.decorator";

@Controller("notifications")
@UseGuards(JwtAuthGuard)
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  /**
   * GET /api/notifications?page=1&limit=20
   * Returns paginated notifications + unreadCount.
   */
  @Get()
  findAll(
    @CurrentUser("id") userId: string,
    @Query("page") page?: string,
    @Query("limit") limit?: string,
  ) {
    return this.notificationService.findAll(
      userId,
      page ? parseInt(page) : 1,
      limit ? parseInt(limit) : 20,
    );
  }

  /**
   * PATCH /api/notifications/read-all
   * Must come BEFORE /:id to avoid route conflict.
   */
  @Patch("read-all")
  markAllRead(@CurrentUser("id") userId: string) {
    return this.notificationService.markAllRead(userId);
  }

  /**
   * PATCH /api/notifications/:id/read
   */
  @Patch(":id/read")
  markRead(@Param("id") id: string, @CurrentUser("id") userId: string) {
    return this.notificationService.markRead(id, userId);
  }
}
