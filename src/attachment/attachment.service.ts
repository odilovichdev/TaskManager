import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from "@nestjs/common";
import { promises as fs } from "fs";
import { join } from "path";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class AttachmentService {
  constructor(private readonly prisma: PrismaService) {}

  private async assertTaskInOrg(taskId: string, organizationId: string) {
    const task = await this.prisma.task.findFirst({
      where: { id: taskId, project: { organizationId } },
      select: { id: true },
    });
    if (!task) throw new NotFoundException("Task not found");
  }

  async findByTask(taskId: string, organizationId: string) {
    await this.assertTaskInOrg(taskId, organizationId);

    return this.prisma.attachment.findMany({
      where: { taskId },
      include: {
        uploadedBy: { select: { id: true, fullName: true, avatar: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  async create(
    file: Express.Multer.File,
    taskId: string,
    uploadedById: string,
    organizationId: string,
  ) {
    const task = await this.prisma.task.findFirst({
      where: { id: taskId, project: { organizationId } },
      select: { id: true },
    });

    if (!task) {
      // Clean up the orphaned file since the task is invalid/cross-org
      await this.deleteFileFromDisk(file.filename).catch(() => {});
      throw new NotFoundException("Task not found");
    }

    return this.prisma.attachment.create({
      data: {
        filename: file.filename,
        originalName: file.originalname,
        mimetype: file.mimetype,
        size: file.size,
        url: `/uploads/${file.filename}`,
        taskId,
        uploadedById,
      },
      include: {
        uploadedBy: { select: { id: true, fullName: true, avatar: true } },
      },
    });
  }

  async remove(id: string, userId: string, organizationId: string) {
    const attachment = await this.prisma.attachment.findFirst({
      where: { id, task: { project: { organizationId } } },
    });

    if (!attachment) {
      throw new NotFoundException("Attachment not found");
    }

    // Only the uploader can delete (org admins bypass via attachment:delete permission)
    if (attachment.uploadedById !== userId) {
      throw new ForbiddenException(
        "Only the uploader can delete this attachment",
      );
    }

    await this.prisma.attachment.delete({ where: { id } });
    await this.deleteFileFromDisk(attachment.filename).catch(() => {
      // Non-critical: file might already be missing; log but don't fail
    });

    return { message: "Attachment deleted" };
  }

  private async deleteFileFromDisk(filename: string) {
    const uploadDest = process.env.UPLOAD_DEST || "./uploads";
    const filePath = join(uploadDest, filename);
    await fs.unlink(filePath);
  }
}
