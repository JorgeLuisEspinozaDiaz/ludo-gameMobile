import { focusManager, QueryClient } from '@tanstack/react-query';
import { AppState, Platform } from 'react-native';
import { ApiError, apiSession } from './httpClient';

/** Errores que no vale la pena reintentar: sin sesión, sin permiso, no existe. */
const FINAL_STATUS = new Set([400, 401, 403, 404, 409, 422]);

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      gcTime: 5 * 60_000,
      retry: (failures, err) =>
        !(err instanceof ApiError && FINAL_STATUS.has(err.status)) &&
        failures < 2,
    },
    mutations: { retry: false },
  },
});

/** React Query: "volver a la app" cuenta como foco (refresca lo que esté desactualizado). */
export function bindQueryFocusToAppState() {
  const sub = AppState.addEventListener('change', status => {
    if (Platform.OS !== 'web') focusManager.setFocused(status === 'active');
  });
  return () => sub.remove();
}

/** Clave de React Query separada por sala: los datos de una sala nunca se mezclan con otra. */
export const apiKey = (key: readonly unknown[]) =>
  ['api', apiSession.getState().tenant, ...key] as const;

/** Marca como desactualizadas las queries de la sala activa que empiecen con `key`. */
export const invalidateApi = (key: readonly unknown[]) =>
  queryClient.invalidateQueries({ queryKey: apiKey(key) });
