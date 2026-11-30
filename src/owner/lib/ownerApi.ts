import { useSessionStore } from '@/auth/store/sessionStore';
import { APP_CONFIG, DIRECTORY_ORIGIN, originFor } from '@/shared/config/app.config';

/**
 * Cliente de la API de cuentas globales (ruta maestra /api/global, sin sala): ingreso del dueño y
 * su panel, con `x-global-token`.
 *
 * Igual que el directorio de salas: primero el host de plataforma y, si no responde (dominio sin
 * configurar, sin HTTPS…), el MISMO endpoint en el dominio de una sala (la ruta es maestra y
 * responde igual en cualquier subdominio). El que funcionó se recuerda para las siguientes.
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

/** Último origen que respondió (se prueba primero). */
let workingOrigin: string | null = null;

/** Servidores a los que se puede hablar (el lector de Yape nativo los usa en el mismo orden). */
export const ownerOrigins = () => candidateOrigins();

function candidateOrigins(): string[] {
  const s = useSessionStore.getState();
  const rooms = [s.tenantKey, ...s.mySalas, ...APP_CONFIG.directoryFallbackTenants].filter(
    (t): t is string => !!t,
  );
  return [workingOrigin, DIRECTORY_ORIGIN, ...rooms.map(t => originFor(t))].filter(
    (o, i, all): o is string => !!o && all.indexOf(o) === i,
  );
}

async function fetchWithTimeout(url: string, init: RequestInit) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), Math.min(APP_CONFIG.requestTimeoutMs, 10_000));
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    const text = await res.text();
    return { res, text };
  } finally {
    clearTimeout(timer);
  }
}

export async function ownerRequest<T>(
  path: string,
  options: { method?: 'GET' | 'POST'; body?: unknown; token?: string | null } = {},
): Promise<T> {
  const init: RequestInit = {
    method: options.method ?? (options.body === undefined ? 'GET' : 'POST'),
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(options.token ? { 'x-global-token': options.token } : {}),
    },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  };

  let reply: { res: Response; text: string } | null = null;
  for (const origin of candidateOrigins()) {
    try {
      const attempt = await fetchWithTimeout(`${origin}/api/global${path}`, init);
      // Un 404 de "ruta no existe" en este host (backend sin actualizar o host que no es el de la
      // API): se prueba el siguiente. Los 404 de la propia API traen `code`/JSON de Nest.
      if (attempt.res.status === 404 && !/"statusCode"/.test(attempt.text) && origin !== candidateOrigins().at(-1)) continue;
      reply = attempt;
      workingOrigin = origin;
      break;
    } catch {
      // Sin respuesta de este host: el siguiente.
    }
  }
  if (!reply) {
    throw new OwnerApiError(
      'No pudimos conectar con el servidor. Revisa tu internet o vuelve a intentarlo en un momento.',
      0,
      'NETWORK',
    );
  }

  const { res, text } = reply;
  let data: { message?: string | string[]; code?: string } | null = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    let message = Array.isArray(data?.message) ? data!.message.join(' · ') : data?.message ?? `Error ${res.status}`;
    // Nest responde "Cannot POST /api/global/..." si el backend todavía no tiene esta función.
    if (res.status === 404 && /^Cannot (GET|POST)/.test(message)) {
      message = 'El servidor aún no tiene esta función. Actualiza y reinicia el backend.';
    }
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
  securityCode?: string | null;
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
  coins: number;
  reason: string;
  grantedBy: string;
  createdAt: string;
  account: { displayName: string; username: string };
}

/** Cuenta global a la que se le pueden cargar monedas. */
export interface OwnerTarget {
  id: string;
  displayName: string;
  username: string;
  coins: number;
  isOwner: boolean;
}

/** Pago de Yape detectado por el celular de un dueño (auto-confirmación de recargas). */
export interface OwnerYapePayment {
  id: string;
  amountCents: number;
  securityCode: string;
  payerName: string | null;
  postedAt: string;
  reportedBy: string;
  /** MATCHED = aprobó una recarga · UNMATCHED = aún sin recarga · AMBIGUOUS = revisar a mano */
  status: 'MATCHED' | 'UNMATCHED' | 'AMBIGUOUS';
  recharge: { id: string; displayName: string; coins: number; tenantName: string } | null;
}
