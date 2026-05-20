import {
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { UpdateOrganizationDto } from "./dto/update-organization.dto";

@Injectable()
export class OrganizationService {
  constructor(private readonly prisma: PrismaService) {}

  async findMy(organizationId: string) {
    const org = await this.prisma.organization.findUnique({
      where: { id: organizationId },
      include: {
        _count: {
          select: {
            users: true,
            projects: true,
          },
        },
      },
    });

    if (!org) {
      throw new NotFoundException("Tashkilot topilmadi");
    }

    return org;
  }

  async update(organizationId: string, dto: UpdateOrganizationDto) {
    const org = await this.prisma.organization.findUnique({
      where: { id: organizationId },
    });

    if (!org) {
      throw new NotFoundException("Tashkilot topilmadi");
    }

    return this.prisma.organization.update({
      where: { id: organizationId },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.logo !== undefined && { logo: dto.logo }),
      },
    });
  }

  async getStats(organizationId: string) {
    const org = await this.prisma.organization.findUnique({
      where: { id: organizationId },
    });

    if (!org) {
      throw new NotFoundException("Tashkilot topilmadi");
    }

    const [totalUsers, totalProjects, totalTasks, activeTasks] =
      await Promise.all([
        this.prisma.user.count({
          where: { organizationId, isActive: true },
        }),
        this.prisma.project.count({
          where: { organizationId },
        }),
        this.prisma.task.count({
          where: { project: { organizationId } },
        }),
        this.prisma.task.count({
          where: {
            project: { organizationId },
            status: { in: ["TODO", "IN_PROGRESS", "REVIEW"] },
          },
        }),
      ]);

    return { totalUsers, totalProjects, totalTasks, activeTasks };
  }
}
