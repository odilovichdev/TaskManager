import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Response } from "express";
import * as bcrypt from "bcrypt";
import { PrismaService } from "../prisma/prisma.service";
import { LoginDto } from "./dto/login.dto";
import { UpdateMeDto } from "./dto/update-me.dto";
import { ChangePasswordDto } from "./dto/change-password.dto";

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async login(dto: LoginDto, res: Response) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      include: { role: true, organization: true },
    });

    if (!user) {
      throw new UnauthorizedException("Email yoki parol noto'g'ri");
    }

    if (!user.isActive) {
      throw new UnauthorizedException("Foydalanuvchi bloklangan");
    }

    const passwordMatch = await bcrypt.compare(dto.password, user.password);
    if (!passwordMatch) {
      throw new UnauthorizedException("Email yoki parol noto'g'ri");
    }

    const { accessToken, refreshToken } = await this.generateTokens(user.id);

    // Hash refresh token before storing
    const hashedRefreshToken = await bcrypt.hash(refreshToken, 10);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { refreshToken: hashedRefreshToken },
    });

    // Set httpOnly cookie
    res.cookie("refresh_token", refreshToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/api/auth",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    const { password: _pw, refreshToken: _rt, ...safeUser } = user;

    return { accessToken, user: safeUser };
  }

  async refresh(refreshToken: string, res: Response) {
    if (!refreshToken) {
      throw new UnauthorizedException("Refresh token topilmadi");
    }

    let payload: any;
    try {
      payload = await this.jwtService.verifyAsync(refreshToken, {
        secret: process.env.JWT_REFRESH_SECRET,
      });
    } catch {
      throw new UnauthorizedException("Refresh token yaroqsiz yoki muddati o'tgan");
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
    });

    if (!user || !user.refreshToken || !user.isActive) {
      throw new UnauthorizedException("Foydalanuvchi topilmadi yoki sessiya tugagan");
    }

    const tokenMatch = await bcrypt.compare(refreshToken, user.refreshToken);
    if (!tokenMatch) {
      throw new UnauthorizedException("Refresh token mos emas");
    }

    const { accessToken, refreshToken: newRefreshToken } = await this.generateTokens(user.id);

    // Rotate refresh token
    const hashedRefreshToken = await bcrypt.hash(newRefreshToken, 10);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { refreshToken: hashedRefreshToken },
    });

    res.cookie("refresh_token", newRefreshToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return { accessToken };
  }

  async logout(userId: string, res: Response) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshToken: null },
    });

    res.clearCookie("refresh_token", { path: "/api/auth" });

    return { message: "Tizimdan chiqildi" };
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { role: true, organization: true },
    });

    if (!user) {
      throw new UnauthorizedException("Foydalanuvchi topilmadi");
    }

    const { password: _pw, refreshToken: _rt, ...safeUser } = user;
    return safeUser;
  }

  /**
   * Update the caller's own profile (email + fullName).
   * No `user:update` permission required — this is self-service.
   * Email uniqueness is enforced.
   */
  async updateMe(userId: string, dto: UpdateMeDto) {
    if (dto.email) {
      const existing = await this.prisma.user.findFirst({
        where: { email: dto.email, NOT: { id: userId } },
        select: { id: true },
      });
      if (existing) {
        throw new ConflictException("Bu email allaqachon ishlatilmoqda");
      }
    }

    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.email !== undefined && { email: dto.email }),
        ...(dto.fullName !== undefined && { fullName: dto.fullName }),
      },
      include: { role: true, organization: true },
    });

    const { password: _pw, refreshToken: _rt, ...safeUser } = user;
    return safeUser;
  }

  /**
   * Change own password — requires the current password as proof.
   * Rotates the refresh token to invalidate all other sessions on the next refresh.
   */
  async changePassword(
    userId: string,
    dto: ChangePasswordDto,
    res: Response,
  ) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException("Foydalanuvchi topilmadi");
    }

    const ok = await bcrypt.compare(dto.currentPassword, user.password);
    if (!ok) {
      throw new BadRequestException("Joriy parol noto'g'ri");
    }

    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException(
        "Yangi parol joriy paroldan farq qilishi kerak",
      );
    }

    const newHash = await bcrypt.hash(dto.newPassword, 10);

    // Issue a fresh refresh token in the same transaction so that other
    // devices using the old refresh token are forced to re-login.
    const { accessToken, refreshToken } = await this.generateTokens(user.id);
    const hashedRefreshToken = await bcrypt.hash(refreshToken, 10);

    await this.prisma.user.update({
      where: { id: userId },
      data: { password: newHash, refreshToken: hashedRefreshToken },
    });

    res.cookie("refresh_token", refreshToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/api/auth",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return { accessToken, message: "Parol o'zgartirildi" };
  }

  private async generateTokens(userId: string) {
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(
        { sub: userId },
        {
          secret: process.env.JWT_SECRET,
          expiresIn: (process.env.JWT_EXPIRES_IN || "15m") as any,
        },
      ),
      this.jwtService.signAsync(
        { sub: userId },
        {
          secret: process.env.JWT_REFRESH_SECRET,
          expiresIn: (process.env.JWT_REFRESH_EXPIRES_IN || "7d") as any,
        },
      ),
    ]);

    return { accessToken, refreshToken };
  }
}
