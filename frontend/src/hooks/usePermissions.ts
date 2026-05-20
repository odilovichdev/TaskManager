import { useUser } from "../stores/authStore";

export const usePermissions = () => {
  const user = useUser();
  const permissions = user?.role?.permissions || [];

  const can = (permission: string) => permissions.includes(permission);
  const canAny = (...perms: string[]) => perms.some((p) => permissions.includes(p));

  return { can, canAny, permissions };
};
