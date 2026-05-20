import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import {
  PERMISSIONS_KEY,
  PERMISSIONS_ANY_KEY,
} from "../decorators/permissions.decorator";

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredAll = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );
    const requiredAny = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_ANY_KEY,
      [context.getHandler(), context.getClass()],
    );

    const hasAllRule = !!requiredAll?.length;
    const hasAnyRule = !!requiredAny?.length;

    // No permission decorator on this route — allow.
    if (!hasAllRule && !hasAnyRule) return true;

    const { user } = context.switchToHttp().getRequest();
    if (!user) return false;

    const userPermissions: string[] = user.role?.permissions || [];

    if (hasAllRule) {
      const ok = requiredAll!.every((p) => userPermissions.includes(p));
      if (!ok) throw new ForbiddenException("Insufficient permissions");
    }

    if (hasAnyRule) {
      const ok = requiredAny!.some((p) => userPermissions.includes(p));
      if (!ok) throw new ForbiddenException("Insufficient permissions");
    }

    return true;
  }
}
