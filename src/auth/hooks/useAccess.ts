import { useMemo } from 'react';
import {
  can,
  hasModule,
  isStaff,
  type ModuleKey,
  type PermissionKey,
} from '../lib/access';
import { useSessionStore } from '../store/sessionStore';

/** Permisos y módulos del plan de la sala (GET /access/me), igual que la web. */
export function useAccess() {
  const access = useSessionStore(s => s.access);
  return useMemo(
    () => ({
      access,
      loaded: access !== null,
      staff: access ? isStaff(access) : false,
      can: (permission: PermissionKey) => can(access, permission),
      hasModule: (module: ModuleKey) => hasModule(access, module),
    }),
    [access],
  );
}
