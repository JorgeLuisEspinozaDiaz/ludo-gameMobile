import { create } from 'zustand';
import { useSessionStore } from '@/auth/store/sessionStore';
import { PREF_KEYS, preferences } from '@/shared/storage/preferences';
import { secureStorage } from '@/shared/storage/secureStorage';
import { onOwnerUnauthorized, ownerRequest, type OwnerAccount } from '../lib/ownerApi';

/** Al cerrar la cuenta global se cierran también las salas donde entró con ella. */
async function closeGlobalSalas() {
  try {
    const raw = await preferences.get(PREF_KEYS.globalSalas);
    const list = raw ? (JSON.parse(raw) as unknown) : [];
    if (Array.isArray(list)) {
      for (const key of list) if (typeof key === 'string') await useSessionStore.getState().forgetSala(key);
    }
  } catch {
    /* nada que cerrar */
  }
  await preferences.remove(PREF_KEYS.globalSalas);
}

/**
 * Sesión de cuenta global en este celular, aparte de las sesiones de sala. Cualquier cuenta
 * global juega en todas las salas con sus monedas globales; las de corona además ven el panel:
 *  - `deviceKey`: el celular ya quedó registrado con un código (para volver a entrar basta
 *    usuario + contraseña).
 *  - `token`: sesión abierta; se guarda cifrada (Keychain/Keystore).
 */
interface Stored {
  deviceKey: string | null;
  token: string | null;
  account: OwnerAccount | null;
}

interface OwnerState extends Stored {
  ready: boolean;
  pending: { recharges: number; payouts: number };
  boot(): Promise<void>;
  checkCode(code: string): Promise<string>;
  login(input: { ticket?: string; username: string; password: string }): Promise<OwnerAccount>;
  logout(): Promise<void>;
  /** El servidor cerró la sesión (cuenta desactivada, contraseña cambiada, celular quitado). */
  dropSession(): void;
  /** La consola quitó este celular: hay que registrarlo con un código nuevo. */
  forgetDevice(): void;
  refreshSummary(): Promise<void>;
}

const KEY = 'global.owner';
const save = (s: Stored) => secureStorage.set(KEY, s);

export const useOwnerStore = create<OwnerState>((set, get) => ({
  ready: false,
  deviceKey: null,
  token: null,
  account: null,
  pending: { recharges: 0, payouts: 0 },

  async boot() {
    const stored = await secureStorage.get<Stored>(KEY);
    set({ deviceKey: stored?.deviceKey ?? null, token: stored?.token ?? null, account: stored?.account ?? null, ready: true });
    if (stored?.token) void get().refreshSummary();
  },

  async checkCode(code) {
    const res = await ownerRequest<{ ticket: string }>('/auth/code', { body: { code } });
    return res.ticket;
  },

  async login({ ticket, username, password }) {
    const res = await ownerRequest<{ token: string; deviceKey?: string; account: OwnerAccount }>('/auth/login', {
      body: {
        ...(ticket ? { ticket } : { deviceKey: get().deviceKey }),
        username: username.trim().toLowerCase(),
        password,
        deviceName: 'App LudoLive',
      },
    });
    const next: Stored = { deviceKey: res.deviceKey ?? get().deviceKey, token: res.token, account: res.account };
    await save(next);
    set(next);
    void get().refreshSummary();
    return res.account;
  },

  async logout() {
    const token = get().token;
    if (token) await ownerRequest('/auth/logout', { method: 'POST', token }).catch(() => undefined);
    get().dropSession();
  },

  dropSession() {
    const had = !!get().token;
    const next: Stored = { deviceKey: get().deviceKey, token: null, account: null };
    void save(next);
    set({ ...next, pending: { recharges: 0, payouts: 0 } });
    if (had) void closeGlobalSalas();
  },

  forgetDevice() {
    const had = !!get().token;
    const next: Stored = { deviceKey: null, token: null, account: null };
    void save(next);
    set({ ...next, pending: { recharges: 0, payouts: 0 } });
    if (had) void closeGlobalSalas();
  },

  async refreshSummary() {
    const { token, account } = get();
    if (!token || !account?.isOwner) return;
    try {
      const s = await ownerRequest<{ pendingRecharges: number; pendingPayouts: number }>('/owner/summary', { token });
      set({ pending: { recharges: s.pendingRecharges, payouts: s.pendingPayouts } });
    } catch {
      /* sin red: se reintenta al volver a la app */
    }
  },
}));

onOwnerUnauthorized(() => useOwnerStore.getState().dropSession());
