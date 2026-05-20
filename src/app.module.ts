import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { ServeStaticModule } from "@nestjs/serve-static";
import { ThrottlerModule, ThrottlerGuard } from "@nestjs/throttler";
import { APP_GUARD } from "@nestjs/core";
import { join } from "path";

// Core modules
import { PrismaModule } from "./prisma/prisma.module";

// Feature modules (scaffold these next)
import { AuthModule } from "./auth/auth.module";
import { UserModule } from "./user/user.module";
import { RoleModule } from "./role/role.module";
import { OrganizationModule } from "./organization/organization.module";
import { ProjectModule } from "./project/project.module";
import { TaskModule } from "./task/task.module";
import { SubtaskModule } from "./subtask/subtask.module";
import { LabelModule } from "./label/label.module";
import { CommentModule } from "./comment/comment.module";
import { AttachmentModule } from "./attachment/attachment.module";
import { NotificationModule } from "./notification/notification.module";
import { ActivityLogModule } from "./activity-log/activity-log.module";
import { AppGatewayModule } from "./gateway/gateway.module";

@Module({
  imports: [
    // Config (global — available in every module via ConfigService)
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    // Rate limiting — default 100 req/min per IP for the whole app.
    // Login endpoint has stricter override via @Throttle decorator.
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),

    // Static file serving: GET /uploads/<filename>
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), "uploads"),
      serveRoot: "/uploads",
    }),

    // Core
    PrismaModule,

    // Features
    AuthModule,
    UserModule,
    RoleModule,
    OrganizationModule,
    ProjectModule,
    TaskModule,
    SubtaskModule,
    LabelModule,
    CommentModule,
    AttachmentModule,
    NotificationModule,
    ActivityLogModule,
    AppGatewayModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
