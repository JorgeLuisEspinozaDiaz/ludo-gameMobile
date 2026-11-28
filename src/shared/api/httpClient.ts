import { createStore, useStore } from 'zustand';
import { APP_CONFIG, originFor } from '@/shared/config/app.config';

/**
 * Cliente REST: mismo contrato que frontend/src/lib/api.ts.
 *  - Prefijo /api, JSON, `Authorization: Bearer <token>` y `x-tenant-id: <sala>`.
 *  - Errores → ApiError con el mensaje y el `code` del servidor.
 * La sala y el token los fija el módulo de sesión (auth) con `configureHttpClient`.
 */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
  }
}

export type TenantErrorCode =
  | 'TENANT_NOT_FOUND'
  | 'TENANT_SUSPENDED'
  | 'TENANT_UNAVAILABLE'
  | 'IP_BLOCKED';
const TENANT_CODES = new Set<string>([
  'TENANT_NOT_FOUND',
  'TENANT_SUSPENDED',
  'TENANT_UNAVAILABLE',
  'IP_BLOCKED',
]);
/** Mismo catálogo que la web: módulo no contratado, suscripción vencida, sin permiso. */
const ACCESS_CODES = new Set([
  'MODULE_NOT_ENABLED',
  'SUBSCRIPTION_INACTIVE',
  'PERMISSION_DENIED',
]);

interface Handlers {
  onTenantError?: (code: TenantErrorCode, message: string) => void;
  onAccessError?: () => void;
  onUnauthorized?: () => void;
}

/** Sala y token activos (reactivos: las queries de React Query se separan por sala). */
export const apiSession = createStore<{
  tenant: string | null;
  token: string | null;
}>(() => ({ tenant: null, token: null }));
export const useApiSession = <T>(
  selector: (s: { tenant: string | null; token: string | null }) => T,
) => useStore(apiSession, selector);

const handlers: Handlers = {};

export function configureHttpClient(
  patch: Partial<{ tenant: string | null; token: string | null }> & Handlers,
) {
  const { tenant, token, ...rest } = patch;
  Object.assign(handlers, rest);
  if (tenant !== undefined || token !== undefined) {
    apiSession.setState({
      ...(tenant !== undefined && { tenant }),
      ...(token !== undefined && { token }),
    });
  }
}

export const getHttpTenant = () => apiSession.getState().tenant;
export const hasHttpToken = () => Boolean(apiSession.getState().token);

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  /** Otra sala (p. ej. para validar una sala antes de elegirla). */
  tenant?: string;
  /**
   * Token a enviar. Por defecto, el de la sala activa; si `tenant` es OTRA sala, ninguno
   * (un token de una sala no sirve en otra).
   */
  token?: string | null;
  signal?: AbortSignal;
}

export async function request<T = unknown>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const session = apiSession.getState();
  const tenant = options.tenant ?? session.tenant;
  if (!tenant) throw new ApiError('Primero elige tu sala', 0, 'NO_TENANT');
  const token =
    options.token !== undefined
      ? options.token
      : tenant === session.tenant
      ? session.token
      : null;
  // Archivos (FormData): fetch arma el multipart con su boundary; no se fija Content-Type.
  const multipart = options.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(multipart ? {} : { 'Content-Type': 'application/json' }),
    Accept: 'application/json',
    'x-tenant-id': tenant,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(),
    APP_CONFIG.requestTimeoutMs,
  );
  options.signal?.addEventListener('abort', () => controller.abort());

  let res: Response;
  try {
    res = await fetch(`${originFor(tenant)}/api${path}`, {
      method: options.method ?? (options.body === undefined ? 'GET' : 'POST'),
      headers,
      body:
        options.body === undefined
          ? undefined
          : multipart
          ? (options.body as FormData)
          : JSON.stringify(options.body),
      signal: controller.signal,
    });
  } catch {
    throw new ApiError(
      'Sin conexión con la sala. Revisa tu internet e inténtalo de nuevo.',
      0,
      'NETWORK',
    );
  } finally {
    clearTimeout(timer);
  }

  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    const message = Array.isArray(data?.message)
      ? data.message.join(' · ')
      : data?.message ?? `Error ${res.status}`;
    const now = apiSession.getState();
    const activeTenant = tenant === now.tenant;
    if (data?.code && TENANT_CODES.has(data.code) && activeTenant)
      handlers.onTenantError?.(data.code, message);
    if (data?.code && ACCESS_CODES.has(data.code)) handlers.onAccessError?.();
    if (res.status === 401 && token && token === now.token && activeTenant)
      handlers.onUnauthorized?.();
    throw new ApiError(message, res.status, data?.code);
  }
  return data as T;
}

export const http = {
  get: <T>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...options, method: 'GET' }),
  post: <T>(
    path: string,
    body?: unknown,
    options?: Omit<RequestOptions, 'method' | 'body'>,
  ) => request<T>(path, { ...options, method: 'POST', body }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'PATCH', body }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
};

export const errorMessage = (err: unknown) =>
  err instanceof Error ? err.message : 'Ocurrió un error';
