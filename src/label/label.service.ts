import {
  Injectable,
  NotFoundException,
  ConflictException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreateLabelDto } from "./dto/create-label.dto";
import { UpdateLabelDto } from "./dto/update-label.dto";

@Injectable()
export class LabelService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * List all labels for an organization with task usage count.
   */
  async findAll(organizationId: string) {
    return this.prisma.label.findMany({
      where: { organizationId },
      include: {
        _count: { select: { tasks: true } },
      },
      orderBy: { name: "asc" },
    });
  }

  /**
   * Create a new label. Name must be unique within the organization.
   */
  async create(dto: CreateLabelDto, organizationId: string) {
    const existing = await this.prisma.label.findFirst({
      where: { organizationId, name: dto.name },
    });

    if (existing) {
      throw new ConflictException(
        `Label with name "${dto.name}" already exists in this organization`,
      );
    }

    return this.prisma.label.create({
      data: {
        name: dto.name,
        color: dto.color,
        organizationId,
      },
    });
  }

  /**
   * Update a label. Re-checks name uniqueness if name is being changed.
   */
  async update(id: string, dto: UpdateLabelDto, organizationId: string) {
    const label = await this.prisma.label.findFirst({
      where: { id, organizationId },
    });

    if (!label) {
      throw new NotFoundException("Label not found");
    }

    if (dto.name && dto.name !== label.name) {
      const duplicate = await this.prisma.label.findFirst({
        where: { organizationId, name: dto.name, NOT: { id } },
      });
      if (duplicate) {
        throw new ConflictException(
          `Label with name "${dto.name}" already exists in this organization`,
        );
      }
    }

    return this.prisma.label.update({
      where: { id },
      data: dto,
    });
  }

  /**
   * Delete a label. Cascade removes all TaskLabel join entries automatically.
   */
  async remove(id: string, organizationId: string) {
    const label = await this.prisma.label.findFirst({
      where: { id, organizationId },
    });

    if (!label) {
      throw new NotFoundException("Label not found");
    }

    await this.prisma.label.delete({ where: { id } });
    return { message: "Label deleted" };
  }
}
