import { Injectable, NotFoundException, Optional } from "@nestjs/common";
import { NotificationType } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { AppGateway } from "../gateway/app.gateway";

export type CreateNotificationInput = {
  userId: string;
  type: NotificationType;
  message: string;
  link?: string;
};

@Injectable()
export class NotificationService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly gateway: AppGateway,
  ) {}

  /**
   * Paginated list of notifications for a user, plus total unread count.
   */
  async findAll(userId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;

    const [notifications, total, unreadCount] = await Promise.all([
      this.prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      this.prisma.notification.count({ where: { userId } }),
      this.prisma.notification.count({ where: { userId, isRead: false } }),
    ]);

    return {
      data: notifications,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        unreadCount,
      },
    };
  }

  /**
   * Mark a single notification as read.
   */
  async markRead(id: string, userId: string) {
    const notification = await this.prisma.notification.findFirst({
      where: { id, userId },
    });

    if (!notification) {
      throw new NotFoundException("Notification not found");
    }

    return this.prisma.notification.update({
      where: { id },
      data: { isRead: true },
    });
  }

  /**
   * Mark all notifications of the current user as read.
   */
  async markAllRead(userId: string) {
    await this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
    return { message: "All notifications marked as read" };
  }

  /**
   * Internal method: create a notification record and push real-time event
   * to the user's WebSocket room.
   */
  async create(data: CreateNotificationInput) {
    const notification = await this.prisma.notification.create({
      data: {
        userId: data.userId,
        type: data.type,
        message: data.message,
        link: data.link,
      },
    });

    // Real-time delivery
    this.gateway?.emitToUser(data.userId, "notification:new", notification);

    return notification;
  }
}
