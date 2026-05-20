import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
} from "@nestjs/websockets";
import { Server, Socket } from "socket.io";
import { Injectable, Logger } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
  },
  namespace: "/ws",
})
export class AppGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(AppGateway.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Register a Socket.IO middleware that authenticates the socket BEFORE the
   * 'connect' event is emitted to the client. This guarantees that
   * `socket.data.userId` and `socket.data.organizationId` are populated
   * before any message handler can run — closing the race condition where
   * a client emits `join:project` immediately after connecting.
   */
  afterInit(server: Server) {
    server.use(async (socket, next) => {
      try {
        const token =
          (socket.handshake.auth?.token as string) ||
          socket.handshake.headers?.authorization?.replace("Bearer ", "");

        if (!token) return next(new Error("Unauthorized"));

        const payload = this.jwtService.verify(token, {
          secret: process.env.JWT_SECRET,
        });

        const user = await this.prisma.user.findUnique({
          where: { id: payload.sub },
          select: { id: true, organizationId: true, isActive: true },
        });

        if (!user || !user.isActive) {
          return next(new Error("Unauthorized"));
        }

        socket.data.userId = user.id;
        socket.data.organizationId = user.organizationId;
        next();
      } catch {
        next(new Error("Unauthorized"));
      }
    });
  }

  handleConnection(client: Socket) {
    const userId = client.data.userId as string | undefined;
    const organizationId = client.data.organizationId as string | undefined;

    // Should never happen — middleware rejects unauthenticated sockets.
    if (!userId || !organizationId) {
      client.disconnect();
      return;
    }

    // Auto-join user-specific room for direct notifications
    client.join(`user:${userId}`);
    // Auto-join own organization room
    client.join(`org:${organizationId}`);
    this.logger.log(`Client connected: ${client.id} (user: ${userId})`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage("join:project")
  async handleJoinProject(
    @MessageBody() data: { projectId: string },
    @ConnectedSocket() client: Socket,
  ) {
    const userId = client.data.userId as string | undefined;
    const organizationId = client.data.organizationId as string | undefined;

    if (!userId || !organizationId || !data?.projectId) {
      return { ok: false, error: "Unauthorized" };
    }

    // Verify project belongs to user's organization
    const project = await this.prisma.project.findFirst({
      where: { id: data.projectId, organizationId },
      select: { id: true },
    });

    if (!project) {
      this.logger.warn(
        `Client ${client.id} (user: ${userId}) tried to join project:${data.projectId} from another org`,
      );
      return { ok: false, error: "Forbidden" };
    }

    client.join(`project:${data.projectId}`);
    this.logger.log(
      `Client ${client.id} joined project:${data.projectId}`,
    );
    return { ok: true };
  }

  @SubscribeMessage("leave:project")
  handleLeaveProject(
    @MessageBody() data: { projectId: string },
    @ConnectedSocket() client: Socket,
  ) {
    if (!data?.projectId) return;
    client.leave(`project:${data.projectId}`);
  }

  // join:organization removed — auto-joined on connection to user's own org only.

  // ─── Helper methods called by other services ────────────────────────────────

  emitToProject(projectId: string, event: string, data: unknown) {
    this.server.to(`project:${projectId}`).emit(event, data);
  }

  emitToUser(userId: string, event: string, data: unknown) {
    this.server.to(`user:${userId}`).emit(event, data);
  }

  emitToOrg(organizationId: string, event: string, data: unknown) {
    this.server.to(`org:${organizationId}`).emit(event, data);
  }
}
