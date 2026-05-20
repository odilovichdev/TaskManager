import { Injectable, UnauthorizedException } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly prisma: PrismaService) {
    const secret = process.env.JWT_SECRET;
    if (!secret || secret.length < 32) {
      throw new Error(
        "JWT_SECRET environment variable is required and must be at least 32 characters long",
      );
    }
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secret,
    });
  }

  async validate(payload: any) {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: { role: true, organization: true },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException();
    }

    // Defense-in-depth: never let password / refreshToken hash flow into req.user.
    // If any controller accidentally returns req.user, secrets stay out.
    const { password: _p, refreshToken: _rt, ...safeUser } = user;
    return safeUser;
  }
}
