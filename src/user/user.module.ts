import { Module } from "@nestjs/common";
import { MulterModule } from "@nestjs/platform-express";
import { UserService } from "./user.service";
import { UserController } from "./user.controller";

@Module({
  imports: [
    MulterModule.register({
      dest: "./uploads/avatars",
    }),
  ],
  controllers: [UserController],
  providers: [UserService],
  exports: [UserService],
})
export class UserModule {}
