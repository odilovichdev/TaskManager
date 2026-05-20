import { Module } from "@nestjs/common";
import { SubtaskController } from "./subtask.controller";
import { SubtaskService } from "./subtask.service";
import { AppGatewayModule } from "../gateway/gateway.module";

@Module({
  imports: [AppGatewayModule],
  controllers: [SubtaskController],
  providers: [SubtaskService],
  exports: [SubtaskService],
})
export class SubtaskModule {}
