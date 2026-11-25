import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import {
  check,
  openSettings,
  request,
  RESULTS,
  type Permission,
  type PermissionStatus,
  type Rationale,
} from 'react-native-permissions';

export interface PermissionState {
  /** null mientras se consulta por primera vez. */
  status: PermissionStatus | null;
  granted: boolean;
  /** Denegado para siempre: solo se puede activar desde Ajustes. */
  blocked: boolean;
  unavailable: boolean;
  /** Pide el permiso (o abre Ajustes si está bloqueado). Devuelve el estado final. */
  request(): Promise<PermissionStatus>;
  openSettings(): Promise<void>;
  refresh(): Promise<void>;
}

/**
 * Núcleo reutilizable para cualquier permiso: consulta al montar y al volver a la app
 * (el usuario pudo cambiarlo en Ajustes), pide el permiso y expone el estado.
 */
export function usePermissionState(
  checker: () => Promise<PermissionStatus>,
  requester: () => Promise<PermissionStatus>,
): PermissionState {
  const [status, setStatus] = useState<PermissionStatus | null>(null);

  const refresh = useCallback(async () => {
    try {
      const next = await checker();
      setStatus(next);
    } catch {
      setStatus(RESULTS.UNAVAILABLE);
    }
  }, [checker]);

  useEffect(() => {
    let alive = true;
    checker()
      .then(next => alive && setStatus(next))
      .catch(() => alive && setStatus(RESULTS.UNAVAILABLE));
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') void refresh();
    });
    return () => {
      alive = false;
      sub.remove();
    };
  }, [checker, refresh]);

  const ask = useCallback(async () => {
    if (status === RESULTS.BLOCKED) {
      await openSettings().catch(() => undefined);
      return RESULTS.BLOCKED;
    }
    const next = await requester().catch(() => RESULTS.UNAVAILABLE);
    setStatus(next);
    return next;
  }, [requester, status]);

  return {
    status,
    granted: status === RESULTS.GRANTED || status === RESULTS.LIMITED,
    blocked: status === RESULTS.BLOCKED,
    unavailable: status === RESULTS.UNAVAILABLE,
    request: ask,
    openSettings: () => openSettings().catch(() => undefined),
    refresh,
  };
}

/** Hook genérico para un permiso del catálogo (cámara, micrófono, ubicación…). */
export function usePermission(permission: Permission, rationale?: Rationale) {
  const checker = useCallback(() => check(permission), [permission]);
  const requester = useCallback(
    () => request(permission, rationale),
    [permission, rationale],
  );
  return usePermissionState(checker, requester);
}
