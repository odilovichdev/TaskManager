import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreateRoleDto } from "./dto/create-role.dto";
import { UpdateRoleDto } from "./dto/update-role.dto";

const ROLE_SELECT = {
  id: true,
  name: true,
  description: true,
  permissions: true,
  isDefault: true,
  organizationId: true,
  createdAt: true,
  updatedAt: true,
  _count: {
    select: { users: true },
  },
};

@Injectable()
export class RoleService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(organizationId: string) {
    return this.prisma.role.findMany({
      where: {
        OR: [
          { organizationId },
          { isDefault: true, organizationId: null },
        ],
      },
      select: ROLE_SELECT,
      orderBy: [{ isDefault: "desc" }, { name: "asc" }],
    });
  }

  async findOne(id: string, organizationId: string) {
    const role = await this.prisma.role.findFirst({
      where: {
        id,
        OR: [
          { organizationId },
          { isDefault: true, organizationId: null },
        ],
      },
      select: ROLE_SELECT,
    });

    if (!role) {
      throw new NotFoundException("Role topilmadi");
    }

    return role;
  }

  async create(dto: CreateRoleDto, organizationId: string) {
    // Check unique name within org
    const existing = await this.prisma.role.findFirst({
      where: { name: dto.name, organizationId },
    });

    if (existing) {
      throw new ConflictException(`"${dto.name}" nomli role allaqachon mavjud`);
    }

    return this.prisma.role.create({
      data: {
        name: dto.name,
        description: dto.description,
        permissions: dto.permissions,
        organizationId,
      },
      select: ROLE_SELECT,
    });
  }

  async update(id: string, dto: UpdateRoleDto, organizationId: string) {
    const role = await this.prisma.role.findFirst({
      where: { id, organizationId },
    });

    if (!role) {
      throw new NotFoundException("Role topilmadi");
    }

    if (role.isDefault) {
      throw new BadRequestException("Default roleni o'zgartirish mumkin emas");
    }

    // Check name uniqueness if name is being changed
    if (dto.name && dto.name !== role.name) {
      const existing = await this.prisma.role.findFirst({
        where: { name: dto.name, organizationId },
      });

      if (existing) {
        throw new ConflictException(`"${dto.name}" nomli role allaqachon mavjud`);
      }
    }

    return this.prisma.role.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.permissions !== undefined && { permissions: dto.permissions }),
      },
      select: ROLE_SELECT,
    });
  }

  async remove(id: string, organizationId: string) {
    const role = await this.prisma.role.findFirst({
      where: { id, organizationId },
      include: { _count: { select: { users: true } } },
    });

    if (!role) {
      throw new NotFoundException("Role topilmadi");
    }

    if (role.isDefault) {
      throw new BadRequestException("Default roleni o'chirish mumkin emas");
    }

    if (role._count.users > 0) {
      throw new BadRequestException(
        `Bu rolega ${role._count.users} ta foydalanuvchi biriktirilgan. Avval ularni boshqa rolega o'tkazing`,
      );
    }

    await this.prisma.role.delete({ where: { id } });

    return { message: "Role o'chirildi" };
  }
}
