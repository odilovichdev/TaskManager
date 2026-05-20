import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from "@nestjs/common";
import * as bcrypt from "bcrypt";
import { PrismaService } from "../prisma/prisma.service";
import { CreateUserDto } from "./dto/create-user.dto";
import { UpdateUserDto } from "./dto/update-user.dto";

const USER_SELECT = {
  id: true,
  email: true,
  fullName: true,
  avatar: true,
  isActive: true,
  roleId: true,
  organizationId: true,
  createdAt: true,
  updatedAt: true,
  role: {
    select: {
      id: true,
      name: true,
      permissions: true,
    },
  },
};

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(organizationId: string) {
    return this.prisma.user.findMany({
      where: { organizationId, isActive: true },
      select: USER_SELECT,
      orderBy: { createdAt: "desc" },
    });
  }

  async findOne(id: string, organizationId: string) {
    const user = await this.prisma.user.findFirst({
      where: { id, organizationId },
      select: USER_SELECT,
    });

    if (!user) {
      throw new NotFoundException("Foydalanuvchi topilmadi");
    }

    return user;
  }

  async create(
    dto: CreateUserDto,
    organizationId: string,
    requesterId: string,
  ) {
    // Check email uniqueness
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (existing) {
      throw new ConflictException("Bu email allaqachon ro'yxatdan o'tgan");
    }

    // Verify role belongs to org or is a default role
    const [requester, role] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: requesterId },
        include: { role: { select: { permissions: true } } },
      }),
      this.prisma.role.findFirst({
        where: {
          id: dto.roleId,
          OR: [{ organizationId }, { isDefault: true, organizationId: null }],
        },
      }),
    ]);

    if (!role) {
      throw new NotFoundException("Role topilmadi");
    }

    // Privilege escalation guard: requester cannot create users with
    // permissions they don't have themselves.
    const requesterPerms = new Set(requester?.role?.permissions ?? []);
    const missing = role.permissions.filter((p) => !requesterPerms.has(p));
    if (missing.length > 0) {
      throw new ForbiddenException(
        `O'zingizda yo'q permissionni boshqaga bera olmaysiz: ${missing.join(", ")}`,
      );
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);

    return this.prisma.user.create({
      data: {
        email: dto.email,
        password: hashedPassword,
        fullName: dto.fullName,
        roleId: dto.roleId,
        organizationId,
      },
      select: USER_SELECT,
    });
  }

  async update(
    id: string,
    dto: UpdateUserDto,
    organizationId: string,
    requesterId: string,
  ) {
    const user = await this.prisma.user.findFirst({
      where: { id, organizationId },
    });

    if (!user) {
      throw new NotFoundException("Foydalanuvchi topilmadi");
    }

    // Check email uniqueness if changing
    if (dto.email && dto.email !== user.email) {
      const existing = await this.prisma.user.findUnique({
        where: { email: dto.email },
      });

      if (existing) {
        throw new ConflictException("Bu email allaqachon ishlatilmoqda");
      }
    }

    // Privilege escalation guards:
    // 1. A user cannot change their own role.
    // 2. A user cannot grant permissions they don't have themselves —
    //    prevents Manager from promoting another user to Admin.
    if (dto.roleId && dto.roleId !== user.roleId) {
      if (id === requesterId) {
        throw new ForbiddenException(
          "O'zingizning rolingizni o'zgartira olmaysiz",
        );
      }

      const [requester, targetRole] = await Promise.all([
        this.prisma.user.findUnique({
          where: { id: requesterId },
          include: { role: { select: { permissions: true } } },
        }),
        this.prisma.role.findFirst({
          where: {
            id: dto.roleId,
            OR: [{ organizationId }, { isDefault: true, organizationId: null }],
          },
          select: { permissions: true },
        }),
      ]);

      if (!targetRole) {
        throw new NotFoundException("Role topilmadi");
      }

      const requesterPerms = new Set(requester?.role?.permissions ?? []);
      const missing = targetRole.permissions.filter(
        (p) => !requesterPerms.has(p),
      );
      if (missing.length > 0) {
        throw new ForbiddenException(
          `O'zingizda yo'q permissionni boshqaga bera olmaysiz: ${missing.join(", ")}`,
        );
      }
    }

    return this.prisma.user.update({
      where: { id },
      data: {
        ...(dto.email !== undefined && { email: dto.email }),
        ...(dto.fullName !== undefined && { fullName: dto.fullName }),
        ...(dto.roleId !== undefined && { roleId: dto.roleId }),
      },
      select: USER_SELECT,
    });
  }

  async remove(id: string, organizationId: string) {
    const user = await this.prisma.user.findFirst({
      where: { id, organizationId },
    });

    if (!user) {
      throw new NotFoundException("Foydalanuvchi topilmadi");
    }

    await this.prisma.user.delete({ where: { id } });
    return { message: "Foydalanuvchi o'chirildi" };
  }

  async uploadAvatar(id: string, filename: string, organizationId: string) {
    const user = await this.prisma.user.findFirst({
      where: { id, organizationId },
    });

    if (!user) {
      throw new NotFoundException("Foydalanuvchi topilmadi");
    }

    return this.prisma.user.update({
      where: { id },
      data: { avatar: filename },
      select: USER_SELECT,
    });
  }
}
