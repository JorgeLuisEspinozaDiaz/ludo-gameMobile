import { create } from 'zustand';
import { FIXED_TENANT } from '@/shared/config/app.config';
import {
  ApiError,
  configureHttpClient,
  errorMessage,
  http,
  type TenantErrorCode,
} from '@/shared/api/httpClient';
import { PREF_KEYS, preferences } from '@/shared/storage/preferences';
import { secureStorage } from '@/shared/storage/secureStorage';
import { useThemeStore } from '@/shared/theme/theme';
import type { Session } from '@/shared/types/api';
import type { AccessMe } from '../lib/access';
import type { TenantPublicInfo } from '../lib/tenant';

/**
 * Sesión del jugador: sala elegida, token y permisos. Mismo flujo que App.tsx de la web:
 * sala → /tenant/public → PIN (/auth/pin-login) → /access/me. El token se guarda cifrado y
 * separado por sala (un token de una sala no sirve en otra).
 */
interface StoredSession {
  token: string;
  session: Session;
}

interface SessionState {
  booting: boolean;
  tenantKey: string | null;
  tenant: TenantPublicInfo | null;
  tenantError: { code: TenantErrorCode; message: string } | null;
  token: string | null;
  session: Session | null;
  access: AccessMe | null;
  authNotice: string | null;
  /** Código de referido que llegó por enlace (?ref=): se envía al entrar con PIN. */
  referralCode: string | null;

  boot(): Promise<void>;
  selectTenant(key: string): Promise<string | null>;
  leaveTenant(): Promise<void>;
  loadTenant(): Promise<void>;
  loadAccess(): Promise<void>;
  login(token: string, session: Session): Promise<void>;
  logout(options?: { notice?: string; remote?: boolean }): Promise<void>;
  setAuthNotice(notice: string | null): void;
  setReferralCode(code: string | null): void;
  renameSelf(displayName: string): void;
}

const sessionKey = (tenant: string) => `session.${tenant}`;
let accessRequest: Promise<void> | null = null;

export const useSessionStore = create<SessionState>((set, get) => ({
  booting: true,
  tenantKey: null,
  tenant: null,
  tenantError: null,
  token: null,
  session: null,
  access: null,
  authNotice: null,
  referralCode: null,

  async boot() {
    const key = FIXED_TENANT ?? (await preferences.get(PREF_KEYS.lastTenant));
    if (key) {
      const stored = await secureStorage.get<StoredSession>(sessionKey(key));
      configureHttpClient({ tenant: key, token: stored?.token ?? null });
      set({
        tenantKey: key,
        token: stored?.token ?? null,
        session: stored?.session ?? null,
      });
      await get().loadTenant();
    }
    set({ booting: false });
  },

  async selectTenant(raw) {
    const key = raw.trim().toLowerCase();
    try {
      const tenant = await http.get<TenantPublicInfo>('/tenant/public', {
        tenant: key,
      });
      const stored = await secureStorage.get<StoredSession>(sessionKey(key));
      const valid =
        stored && stored.session.tenantId === tenant.id ? stored : null;
      if (stored && !valid) await secureStorage.remove(sessionKey(key));
      await preferences.set(PREF_KEYS.lastTenant, key);
      configureHttpClient({ tenant: key, token: valid?.token ?? null });
      useThemeStore.getState().applyPalette(tenant.palette);
      set({
        tenantKey: key,
        tenant,
        tenantError: null,
        token: valid?.token ?? null,
        session: valid?.session ?? null,
        access: null,
        authNotice: null,
      });
      return null;
    } catch (err) {
      if (err instanceof ApiError && err.code === 'TENANT_NOT_FOUND')
        return `No encontramos la sala «${key}». Revisa el nombre que te dio el organizador.`;
      if (err instanceof ApiError && err.code === 'TENANT_SUSPENDED')
        return 'Esta sala está suspendida por ahora.';
      return errorMessage(err);
    }
  },

  async leaveTenant() {
    await preferences.remove(PREF_KEYS.lastTenant);
    configureHttpClient({ tenant: null, token: null });
    useThemeStore.getState().applyPalette(null);
    set({
      tenantKey: null,
      tenant: null,
      tenantError: null,
      token: null,
      session: null,
      access: null,
    });
  },

  async loadTenant() {
    const key = get().tenantKey;
    if (!key) return;
    try {
      const tenant = await http.get<TenantPublicInfo>('/tenant/public', {
        tenant: key,
      });
      if (get().tenantKey !== key) return;
      useThemeStore.getState().applyPalette(tenant.palette);
      set({ tenant, tenantError: null });
      const { session } = get();
      // Sesión guardada de otra instalación de la sala: se descarta.
      if (session && session.tenantId !== tenant.id)
        await get().logout({ remote: false });
    } catch {
      /* errores de sala → tenantError (handler); de red → se reintenta al volver a la app */
    }
  },

  async loadAccess() {
    if (!get().token) return;
    accessRequest ??= http
      .get<AccessMe>('/access/me')
      .then(access => {
        if (get().token) set({ access });
      })
      .catch(err => {
        if (err instanceof ApiError && err.status === 401) return;
        if (!get().access) setTimeout(() => void get().loadAccess(), 3000);
      })
      .finally(() => {
        accessRequest = null;
      });
    return accessRequest;
  },

  async login(token, session) {
    const key = get().tenantKey;
    if (!key) return;
    await secureStorage.set(sessionKey(key), {
      token,
      session,
    } satisfies StoredSession);
    configureHttpClient({ token });
    set({ token, session, access: null, authNotice: null });
    void get().loadAccess();
  },

  async logout({ notice, remote = true } = {}) {
    const key = get().tenantKey;
    // "Salir" libera la sesión única en el servidor (para entrar desde la web u otro celular).
    if (remote && get().token)
      await http.post('/auth/logout').catch(() => undefined);
    if (key) await secureStorage.remove(sessionKey(key));
    configureHttpClient({ token: null });
    set({
      token: null,
      session: null,
      access: null,
      authNotice: notice ?? null,
    });
  },

  setAuthNotice: authNotice => set({ authNotice }),
  setReferralCode: referralCode => set({ referralCode }),

  renameSelf(displayName) {
    const { session, token, tenantKey } = get();
    if (!session || !token || !tenantKey) return;
    const next = { ...session, displayName };
    set({ session: next });
    void secureStorage.set(sessionKey(tenantKey), {
      token,
      session: next,
    } satisfies StoredSession);
  },
}));

// Respuestas de la API que afectan la sesión (registradas una sola vez).
configureHttpClient({
  onTenantError: (code, message) =>
    useSessionStore.setState({ tenantError: { code, message } }),
  onAccessError: () => void useSessionStore.getState().loadAccess(),
  onUnauthorized: () =>
    void useSessionStore
      .getState()
      .logout({
        remote: false,
        notice: 'Tu sesión se cerró. Vuelve a entrar con tu PIN.',
      }),
});
