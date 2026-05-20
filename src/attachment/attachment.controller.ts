import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  ParseFilePipe,
  MaxFileSizeValidator,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { AttachmentService } from "./attachment.service";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../common/guards/permissions.guard";
import { Permissions } from "../common/decorators/permissions.decorator";
import { CurrentUser } from "../common/decorators/current-user.decorator";

@Controller()
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class AttachmentController {
  constructor(private readonly attachmentService: AttachmentService) {}

  @Get("tasks/:taskId/attachments")
  @Permissions("task:read")
  findByTask(
    @Param("taskId") taskId: string,
    @CurrentUser("organizationId") organizationId: string,
  ) {
    return this.attachmentService.findByTask(taskId, organizationId);
  }

  @Post("tasks/:taskId/attachments")
  @Permissions("attachment:upload")
  @UseInterceptors(FileInterceptor("file"))
  upload(
    @Param("taskId") taskId: string,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({
            maxSize: parseInt(process.env.MAX_FILE_SIZE ?? "10485760"),
          }),
        ],
      }),
    )
    file: Express.Multer.File,
    @CurrentUser() user: any,
  ) {
    return this.attachmentService.create(file, taskId, user.id, user.organizationId);
  }

  @Delete("attachments/:id")
  @Permissions("attachment:delete")
  remove(@Param("id") id: string, @CurrentUser() user: any) {
    return this.attachmentService.remove(id, user.id, user.organizationId);
  }
}
