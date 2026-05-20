import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { AppGateway } from "./app.gateway";
import { PrismaModule } from "../prisma/prisma.module";

@Module({
  imports: [JwtModule.register({}), PrismaModule],
  providers: [AppGateway],
  exports: [AppGateway],
})
export class AppGatewayModule {}
