import { SetMetadata } from "@nestjs/common";

export const PERMISSIONS_KEY = "permissions";
export const PERMISSIONS_ANY_KEY = "permissions_any";

/**
 * Require ALL listed permissions (AND semantics).
 *   @Permissions("project:create", "project:read")
 */
export const Permissions = (...permissions: string[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);

/**
 * Require ANY ONE of the listed permissions (OR semantics).
 * Useful for read-only resources that several roles legitimately need —
 * e.g. role list is needed by anyone who can manage users.
 *   @RequireAnyPermission("role:read", "user:create", "user:update")
 */
export const RequireAnyPermission = (...permissions: string[]) =>
  SetMetadata(PERMISSIONS_ANY_KEY, permissions);
