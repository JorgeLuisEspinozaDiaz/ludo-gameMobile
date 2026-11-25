import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryOptions,
} from '@tanstack/react-query';
import { ApiError, http, useApiSession } from './httpClient';
import { toast } from '@/shared/ui/organisms/toastStore';

/**
 * Hooks reutilizables para consumir la API con React Query. Cada feature declara sus
 * endpoints con estas dos piezas; el cliente HTTP ya pone sala, token y manejo de errores.
 *
 *   const withdrawals = useApiQuery<WithdrawalRequest[]>(['withdrawals'], '/withdrawals/me');
 *   const request = useApiMutation<{ amountCents: number }>({ path: '/withdrawals/me', invalidate: [['withdrawals']] });
 */

type QueryOpts<T> = Omit<
  UseQueryOptions<T, ApiError, T, readonly unknown[]>,
  'queryKey' | 'queryFn'
> & {
  /** false = endpoint público (no requiere sesión), como /tenant/public. */
  auth?: boolean;
};

export function useApiQuery<T>(
  key: readonly unknown[],
  path: string | null,
  { auth = true, enabled = true, ...options }: QueryOpts<T> = {},
) {
  const tenant = useApiSession(s => s.tenant);
  const token = useApiSession(s => s.token);
  return useQuery<T, ApiError, T, readonly unknown[]>({
    queryKey: ['api', tenant, ...key],
    queryFn: ({ signal }) => http.get<T>(path!, { signal }),
    enabled: Boolean(tenant && path && (!auth || token) && enabled),
    ...options,
  });
}

interface MutationConfig<TVars, TData> {
  method?: 'POST' | 'PATCH' | 'DELETE';
  /** Ruta fija o calculada con las variables (p. ej. `/rewards/${id}/redeem`). */
  path: string | ((vars: TVars) => string);
  /** Cuerpo a enviar (por defecto, las variables tal cual). */
  body?: (vars: TVars) => unknown;
  /** Queries que quedan desactualizadas al terminar bien. */
  invalidate?: readonly (readonly unknown[])[];
  /** Mensaje de éxito (toast). */
  successMessage?: string | ((data: TData, vars: TVars) => string);
  /** false = no mostrar el error en un toast (la pantalla lo muestra). */
  toastErrors?: boolean;
  onSuccess?: (data: TData, vars: TVars) => void;
}

export function useApiMutation<TVars = void, TData = unknown>(
  config: MutationConfig<TVars, TData>,
) {
  const client = useQueryClient();
  const tenant = useApiSession(s => s.tenant);
  return useMutation<TData, ApiError, TVars>({
    mutationFn: vars => {
      const path =
        typeof config.path === 'function' ? config.path(vars) : config.path;
      const body = config.body
        ? config.body(vars)
        : vars === undefined
        ? undefined
        : vars;
      const method = config.method ?? 'POST';
      return method === 'POST'
        ? http.post<TData>(path, body)
        : method === 'PATCH'
        ? http.patch<TData>(path, body)
        : http.delete<TData>(path);
    },
    onSuccess: (data, vars) => {
      for (const key of config.invalidate ?? [])
        void client.invalidateQueries({ queryKey: ['api', tenant, ...key] });
      if (config.successMessage) {
        toast.success(
          typeof config.successMessage === 'function'
            ? config.successMessage(data, vars)
            : config.successMessage,
        );
      }
      config.onSuccess?.(data, vars);
    },
    onError: err => {
      if (config.toastErrors !== false) toast.error(err.message);
    },
  });
}
