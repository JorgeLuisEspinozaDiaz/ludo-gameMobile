import { APP_CONFIG, DIRECTORY_ORIGIN } from '@/shared/config/app.config';

/**
 * Cliente de la API de cuentas globales (ruta maestra /api/global, sin sala): ingreso del dueño y
 * su panel. Va al host de plataforma (el mismo del directorio de salas) con `x-global-token`.
 */
export class OwnerApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
  }
}

let unauthorized: (() => void) | null = null;
/** El store de dueño cierra la sesión local si el servidor la da por cerrada. */
export const onOwnerUnauthorized = (fn: () => void) => {
  unauthorized = fn;
};

export async function ownerRequest<T>(
  path: string,
  options: { method?: 'GET' | 'POST'; body?: unknown; token?: string | null } = {},
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), APP_CONFIG.requestTimeoutMs);
  let res: Response;
  try {
    res = await fetch(`${DIRECTORY_ORIGIN}/api/global${path}`, {
      method: options.method ?? (options.body === undefined ? 'GET' : 'POST'),
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(options.token ? { 'x-global-token': options.token } : {}),
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: controller.signal,
    });
  } catch {
    clearTimeout(timer);
    throw new OwnerApiError('Sin conexión. Revisa tu internet.', 0, 'NETWORK');
  }
  const text = await res.text().finally(() => clearTimeout(timer));
  let data: { message?: string | string[]; code?: string } | null = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    const message = Array.isArray(data?.message) ? data!.message.join(' · ') : data?.message ?? `Error ${res.status}`;
    if (res.status === 401 && data?.code === 'GLOBAL_SESSION') unauthorized?.();
    throw new OwnerApiError(message, res.status, data?.code);
  }
  return data as T;
}

// ── Tipos de la API ──

export interface OwnerAccount {
  id: string;
  displayName: string;
  username: string;
  isOwner: boolean;
}

type Status = 'PENDING' | 'APPROVED' | 'REJECTED';
interface RoomRef {
  name: string;
  subdomain: string;
}

export interface OwnerRecharge {
  id: string;
  username: string;
  displayName: string;
  coins: number;
  amountCents: number;
  operationCode: string | null;
  status: Status;
  note: string | null;
  resolvedBy?: string | null;
  createdAt: string;
  resolvedAt: string | null;
  tenant: RoomRef;
}

export interface OwnerPayout {
  id: string;
  coins: number;
  grossCents: number;
  sharePercent: number;
  amountCents: number;
  yapeNumber: string;
  yapeName: string;
  requestedByName: string;
  status: Status;
  reference: string | null;
  note: string | null;
  resolvedBy?: string | null;
  createdAt: string;
  resolvedAt: string | null;
  tenant: RoomRef;
}

export interface OwnerGrant {
  id: string;
  username: string;
  displayName: string;
  coins: number;
  reason: string;
  grantedBy: string;
  createdAt: string;
  tenant: RoomRef;
}

export interface OwnerRoom {
  id: string;
  name: string;
  subdomain: string;
}

export interface OwnerPlayer {
  id: string;
  username: string;
  displayName: string;
  coins: number;
}
