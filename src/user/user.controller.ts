import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { diskStorage } from "multer";
import { extname } from "path";
import { v4 as uuidv4 } from "uuid";
import { UserService } from "./user.service";
import { CreateUserDto } from "./dto/create-user.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../common/guards/permissions.guard";
import { Permissions } from "../common/decorators/permissions.decorator";
import { CurrentUser } from "../common/decorators/current-user.decorator";

const avatarStorage = diskStorage({
  destination: "./uploads/avatars",
  filename: (_req, file, cb) => {
    const uniqueName = `${uuidv4()}${extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

@Controller("users")
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get()
  @Permissions("user:read")
  findAll(@CurrentUser("organizationId") organizationId: string) {
    return this.userService.findAll(organizationId);
  }

  @Get(":id")
  @Permissions("user:read")
  findOne(
    @Param("id") id: string,
    @CurrentUser("organizationId") organizationId: string,
  ) {
    return this.userService.findOne(id, organizationId);
  }

  @Post()
  @Permissions("user:create")
  create(
    @Body() dto: CreateUserDto,
    @CurrentUser("id") requesterId: string,
    @CurrentUser("organizationId") organizationId: string,
  ) {
    return this.userService.create(dto, organizationId, requesterId);
  }

  @Patch(":id")
  @Permissions("user:update")
  update(
    @Param("id") id: string,
    @Body() dto: UpdateUserDto,
    @CurrentUser("id") requesterId: string,
    @CurrentUser("organizationId") organizationId: string,
  ) {
    return this.userService.update(id, dto, organizationId, requesterId);
  }

  @Delete(":id")
  @Permissions("user:delete")
  remove(
    @Param("id") id: string,
    @CurrentUser("organizationId") organizationId: string,
  ) {
    return this.userService.remove(id, organizationId);
  }

  @Patch(":id/avatar")
  @Permissions("user:update")
  @UseInterceptors(
    FileInterceptor("avatar", {
      storage: avatarStorage,
      limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
      fileFilter: (_req, file, cb) => {
        const allowedExt = /\.(jpg|jpeg|png|webp)$/i;
        const allowedMime = new Set([
          "image/jpeg",
          "image/png",
          "image/webp",
        ]);
        if (
          !allowedExt.test(file.originalname) ||
          !allowedMime.has(file.mimetype)
        ) {
          return cb(
            new BadRequestException("Faqat JPG, PNG, WEBP formatlar ruxsat etilgan"),
            false,
          );
        }
        cb(null, true);
      },
    }),
  )
  uploadAvatar(
    @Param("id") id: string,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser("organizationId") organizationId: string,
  ) {
    if (!file) {
      throw new BadRequestException("Fayl yuborilmadi");
    }
    return this.userService.uploadAvatar(id, file.filename, organizationId);
  }
}
