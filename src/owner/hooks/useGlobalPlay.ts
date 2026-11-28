import { useEffect, useRef } from 'react';
import { useSessionStore } from '@/auth/store/sessionStore';
import { originFor } from '@/shared/config/app.config';
import { PREF_KEYS, preferences } from '@/shared/storage/preferences';
import type { Session } from '@/shared/types/api';
import { toast } from '@/shared/ui/organisms/toastStore';
import { useOwnerStore } from '../store/ownerStore';

/** Salas en las que se entró con la cuenta global (para cerrarlas al salir de ella). */
export async function globalSalas(): Promise<string[]> {
  try {
    const raw = await preferences.get(PREF_KEYS.globalSalas);
    const list = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

async function rememberGlobalSala(key: string) {
  const list = await globalSalas();
  if (!list.includes(key)) await preferences.set(PREF_KEYS.globalSalas, JSON.stringify([...list, key]));
}

/** Entra a la sala como jugador con la cuenta global (crea su usuario la primera vez). */
async function enterWithGlobal(tenant: string, globalToken: string) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    const res = await fetch(`${originFor(tenant)}/api/auth/global`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'x-tenant-id': tenant,
        'x-global-token': globalToken,
      },
      body: '{}',
      signal: controller.signal,
    });
    const data = (await res.json().catch(() => null)) as
      | { token?: string; session?: Session; message?: string; code?: string }
      | null;
    if (!res.ok || !data?.token || !data.session) {
      throw Object.assign(new Error(data?.message ?? `Error ${res.status}`), { status: res.status, code: data?.code });
    }
    return { token: data.token, session: data.session };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Con la cuenta global abierta, al llegar a una sala donde este celular no tiene cuenta, entra
 * solo como jugador (su usuario de esa sala, con su mochila). Regala con sus monedas globales.
 * Un intento por sala y por sesión global (si falla, no se reintenta en bucle).
 */
export function useGlobalPlay() {
  const tenantKey = useSessionStore(s => s.tenantKey);
  const tenantReady = useSessionStore(s => !!s.tenant && s.tenant.subdomain === s.tenantKey);
  const salaToken = useSessionStore(s => s.token);
  const globalToken = useOwnerStore(s => s.token);
  const tried = useRef(new Set<string>());

  useEffect(() => {
    tried.current.clear();
  }, [globalToken]);

  useEffect(() => {
    if (!tenantKey || !tenantReady || salaToken || !globalToken) return;
    if (tried.current.has(tenantKey)) return;
    tried.current.add(tenantKey);
    void (async () => {
      try {
        const res = await enterWithGlobal(tenantKey, globalToken);
        await rememberGlobalSala(tenantKey);
        await useSessionStore.getState().loginFor(tenantKey, res.token, res.session);
      } catch (err) {
        const e = err as { status?: number; code?: string; message?: string };
        if (e.status === 401 && e.code === 'GLOBAL_SESSION') useOwnerStore.getState().dropSession();
        else if (e.status && e.status !== 404) toast.error(e.message ?? 'No se pudo entrar con tu cuenta global');
      }
    })();
  }, [tenantKey, tenantReady, salaToken, globalToken]);
}
