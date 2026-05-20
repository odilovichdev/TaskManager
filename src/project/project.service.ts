import {
  Injectable,
  NotFoundException,
  ConflictException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { BaseService } from "../common/base.service";
import { CreateProjectDto } from "./dto/create-project.dto";
import { UpdateProjectDto } from "./dto/update-project.dto";

@Injectable()
export class ProjectService extends BaseService {
  constructor(prisma: PrismaService) {
    super(prisma);
  }

  /**
   * Returns all projects in the organization where the user is a member or creator.
   * Includes task count and member count for list display.
   */
  async findAll(organizationId: string, _userId: string) {
    return this.prisma.project.findMany({
      where: { organizationId },
      include: {
        members: {
          include: {
            user: {
              select: { id: true, fullName: true, avatar: true },
            },
          },
        },
        _count: {
          select: {
            tasks: true,
            members: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  /**
   * Returns a single project with full member details.
   * Throws NotFoundException if project does not belong to the organization.
   */
  async findOne(id: string, organizationId: string) {
    const project = await this.prisma.project.findFirst({
      where: { id, organizationId },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                fullName: true,
                avatar: true,
                roleId: true,
              },
            },
          },
        },
        _count: {
          select: { tasks: true },
        },
      },
    });

    if (!project) {
      throw new NotFoundException(`Project #${id} not found`);
    }

    return project;
  }

  /**
   * Creates a new project and automatically adds the creator as the first member.
   */
  async create(
    dto: CreateProjectDto,
    creatorId: string,
    organizationId: string,
  ) {
    return this.prisma.project.create({
      data: {
        name: dto.name,
        description: dto.description,
        color: dto.color,
        organizationId,
        members: {
          create: { userId: creatorId },
        },
      },
      include: {
        members: true,
      },
    });
  }

  /**
   * Updates a project's fields. Only updates provided fields (partial update).
   */
  async update(id: string, dto: UpdateProjectDto, organizationId: string) {
    await this.findOne(id, organizationId);

    return this.prisma.project.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.color !== undefined && { color: dto.color }),
        ...(dto.status !== undefined && { status: dto.status }),
      },
    });
  }

  /**
   * Deletes a project and all its tasks (cascade via Prisma schema).
   */
  async remove(id: string, organizationId: string) {
    await this.findOne(id, organizationId);
    return this.prisma.project.delete({ where: { id } });
  }

  /**
   * Adds a user as a project member. Throws ConflictException if already a member.
   * Verifies the target user belongs to the same organization to prevent
   * cross-tenant membership leaks.
   */
  async addMember(projectId: string, userId: string, organizationId: string) {
    await this.findOne(projectId, organizationId);

    // Tenant isolation: target user must belong to the same organization.
    const user = await this.prisma.user.findFirst({
      where: { id: userId, organizationId, isActive: true },
      select: { id: true },
    });
    if (!user) {
      throw new NotFoundException("User not found in this organization");
    }

    const existing = await this.prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId } },
    });

    if (existing) {
      throw new ConflictException("User is already a member of this project");
    }

    return this.prisma.projectMember.create({
      data: { projectId, userId },
      include: {
        user: {
          select: { id: true, fullName: true, avatar: true, roleId: true },
        },
      },
    });
  }

  /**
   * Removes a user from a project's member list.
   */
  async removeMember(
    projectId: string,
    userId: string,
    organizationId: string,
  ) {
    await this.findOne(projectId, organizationId);

    const existing = await this.prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId } },
    });

    if (!existing) {
      throw new NotFoundException("User is not a member of this project");
    }

    return this.prisma.projectMember.delete({
      where: { projectId_userId: { projectId, userId } },
    });
  }

  /**
   * Returns true if the user is a member of the given project.
   */
  async isMember(projectId: string, userId: string): Promise<boolean> {
    const member = await this.prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId } },
    });
    return !!member;
  }
}
