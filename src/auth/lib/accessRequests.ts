import { ApiError, http } from '@/shared/api/httpClient';
import { preferences } from '@/shared/storage/preferences';
import { secureStorage } from '@/shared/storage/secureStorage';
import type { Session } from '@/shared/types/api';

/**
 * Solicitud de acceso enviada desde este celular a una sala ("Quiero jugar"). El token secreto
 * va al almacén cifrado: con él la app reclama la aprobación aunque haya estado cerrada.
 */
export interface StoredAccessRequest {
  id: string;
  token: string;
  displayName: string;
  /** ISO de cuándo se envió. */
  at: string;
}

export type ClaimResult =
  | { status: 'PENDING' | 'REJECTED' | 'CLAIMED' | 'APPROVED_NO_ACCOUNT' | 'GONE' }
  | { status: 'APPROVED'; token: string; session: Session };

const storageKey = (tenant: string) => `access-request.${tenant}`;
/** Índice (no sensible) de salas con solicitud pendiente: el Keychain no se puede listar. */
const INDEX_KEY = 'ludolive.pending-access';

async function readIndex(): Promise<string[]> {
  try {
    const raw = await preferences.get(INDEX_KEY);
    const list = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(list)
      ? list.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

async function writeIndex(list: string[]) {
  await preferences.set(INDEX_KEY, JSON.stringify([...new Set(list)]));
}

export const accessRequests = {
  get: (tenant: string) =>
    secureStorage.get<StoredAccessRequest>(storageKey(tenant)),
  async save(tenant: string, request: StoredAccessRequest) {
    await secureStorage.set(storageKey(tenant), request);
    await writeIndex([...(await readIndex()), tenant]);
  },
  async clear(tenant: string) {
    await secureStorage.remove(storageKey(tenant));
    await writeIndex((await readIndex()).filter(t => t !== tenant));
  },
  /** Salas con una solicitud pendiente en este celular. */
  pendingTenants: readIndex,
};

/** "Quiero jugar": nombre, celular y mensaje (POST /public/access-requests, sin sesión). */
export async function sendAccessRequest(
  tenant: string,
  input: {
    displayName: string;
    phone: string;
    message?: string;
    referralCode?: string | null;
  },
): Promise<StoredAccessRequest> {
  const res = await http.post<{ id: string; watchToken: string }>(
    '/public/access-requests',
    {
      displayName: input.displayName.trim(),
      phone: input.phone,
      message: input.message?.trim() || null,
      referralCode: input.referralCode || null,
    },
    { tenant, token: null },
  );
  const stored: StoredAccessRequest = {
    id: res.id,
    token: res.watchToken,
    displayName: input.displayName.trim(),
    at: new Date().toISOString(),
  };
  await accessRequests.save(tenant, stored);
  return stored;
}

/** Si el nombre ya existe en la sala, el backend sugiere variantes libres ("Ana 2"…). */
export async function nameSuggestions(
  tenant: string,
  name: string,
): Promise<{ exists: boolean; suggestions: string[] }> {
  try {
    return await http.get(
      `/public/access-name-suggestions?name=${encodeURIComponent(name)}`,
      { tenant, token: null },
    );
  } catch {
    return { exists: false, suggestions: [] };
  }
}

/**
 * Reclama la solicitud guardada de una sala. Aprobada → devuelve la sesión (entra sin PIN) y la
 * solicitud se borra; rechazada o inexistente → también se borra; pendiente → queda.
 */
export async function claimAccessRequest(
  tenant: string,
): Promise<ClaimResult | null> {
  const stored = await accessRequests.get(tenant);
  if (!stored) return null;
  try {
    const res = await http.post<{
      status: 'PENDING' | 'REJECTED' | 'CLAIMED' | 'APPROVED';
      login: { token: string; session: Session } | null;
    }>(
      `/public/access-requests/${encodeURIComponent(stored.id)}/claim`,
      { token: stored.token },
      { tenant, token: null },
    );
    if (res.status === 'PENDING') return { status: 'PENDING' };
    await accessRequests.clear(tenant);
    if (res.status === 'APPROVED' && res.login)
      return {
        status: 'APPROVED',
        token: res.login.token,
        session: res.login.session,
      };
    if (res.status === 'APPROVED') return { status: 'APPROVED_NO_ACCOUNT' };
    return { status: res.status };
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      await accessRequests.clear(tenant);
      return { status: 'GONE' };
    }
    throw err;
  }
}
