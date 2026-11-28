import { create } from 'zustand';
import { FIXED_TENANT } from '@/shared/config/app.config';
import {
  ApiError,
  configureHttpClient,
  errorMessage,
  http,
  type TenantErrorCode,
} from '@/shared/api/httpClient';
import { nativeApp } from '@/shared/native/nativeApp';
import { PREF_KEYS, preferences } from '@/shared/storage/preferences';
import { secureStorage } from '@/shared/storage/secureStorage';
import { useThemeStore } from '@/shared/theme/theme';
import type { Session } from '@/shared/types/api';
import { toast } from '@/shared/ui/organisms/toastStore';
import type { AccessMe } from '../lib/access';
import {
  accessRequests,
  claimAccessRequest,
  type ClaimResult,
  type StoredAccessRequest,
} from '../lib/accessRequests';
import type { TenantPublicInfo } from '../lib/tenant';

/**
 * Sesión del jugador en la app LudoLive (todas las salas):
 *  - `tenantKey` es la sala VISIBLE en el feed; al deslizar cambia (selectTenant).
 *  - Cada sala guarda su propia sesión cifrada (Keychain/Keystore): un token de una sala no
 *    sirve en otra, y volver a una sala donde ya entré no pide nada.
 *  - "Mis salas" (`mySalas`) son las salas donde este celular tiene cuenta.
 *  - `pendingRequest` es la solicitud de acceso que este celular envió a la sala visible.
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
  /** Salas (subdominios) donde este celular tiene cuenta. */
  mySalas: string[];
  /** Solicitud de acceso pendiente de la sala visible (enviada desde este celular). */
  pendingRequest: StoredAccessRequest | null;

  boot(): Promise<void>;
  selectTenant(key: string): Promise<string | null>;
  leaveTenant(): Promise<void>;
  loadTenant(): Promise<void>;
  loadAccess(): Promise<void>;
  /** Entra en la sala visible. */
  login(token: string, session: Session): Promise<void>;
  /** Entra en una sala concreta (aunque el jugador ya haya deslizado a otra). */
  loginFor(tenant: string, token: string, session: Session): Promise<void>;
  logout(options?: { notice?: string; remote?: boolean }): Promise<void>;
  setPendingRequest(tenant: string, request: StoredAccessRequest | null): void;
  /** Borra la sesión guardada de una sala (p. ej. la que abrió la cuenta global al cerrar su sesión). */
  forgetSala(tenant: string): Promise<void>;
  /** Reclama la solicitud guardada de una sala: aprobada → entra sola. */
  checkAccessRequest(tenant: string): Promise<ClaimResult | null>;
  /** Al abrir o volver a la app: revisa las solicitudes pendientes de todas las salas. */
  checkAllAccessRequests(): Promise<void>;
  setAuthNotice(notice: string | null): void;
  setReferralCode(code: string | null): void;
  /** Cambios de mi propio perfil (nombre, foto): se guardan con la sesión de la sala visible. */
  patchSelf(patch: Partial<Pick<Session, 'displayName' | 'avatarUrl'>>): void;
  /** Vuelve a leer mi perfil (/auth/me): la sesión guardada puede ser anterior a la foto. */
  refreshSelf(): Promise<void>;
}

const sessionKey = (tenant: string) => `session.${tenant}`;

/** Sesión guardada de una sala, sin volverla la sala activa. */
export const readStoredSession = (tenant: string) =>
  secureStorage.get<StoredSession>(sessionKey(tenant));
/** Dedupe de /access/me por sala (al deslizar no se mezclan respuestas). */
const accessRequestsInFlight = new Map<string, Promise<void>>();
/** Cada selectTenant lleva un número: si el jugador ya deslizó a otra sala, la respuesta vieja se ignora. */
let selectSeq = 0;

async function readMySalas(): Promise<string[]> {
  try {
    const raw = await preferences.get(PREF_KEYS.mySalas);
    const list = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(list)
      ? list.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

async function saveMySalas(list: string[]) {
  await preferences.set(PREF_KEYS.mySalas, JSON.stringify(list));
}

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
  mySalas: [],
  pendingRequest: null,

  async boot() {
    set({ mySalas: await readMySalas() });
    // App de una sola sala (marca blanca): se abre directo en ella. LudoLive: el feed elige.
    if (FIXED_TENANT) await get().selectTenant(FIXED_TENANT);
    set({ booting: false });
    void get().checkAllAccessRequests();
  },

  async selectTenant(raw) {
    const key = raw.trim().toLowerCase();
    const seq = ++selectSeq;
    try {
      const [tenant, stored, pending] = await Promise.all([
        http.get<TenantPublicInfo>('/tenant/public', {
          tenant: key,
          token: null,
        }),
        secureStorage.get<StoredSession>(sessionKey(key)),
        accessRequests.get(key),
      ]);
      // Mientras tanto el jugador deslizó a otra sala: esta respuesta ya no sirve.
      if (seq !== selectSeq) return null;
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
        pendingRequest: valid ? null : pending,
      });
      if (valid) {
        void get().loadAccess();
        void get().refreshSelf();
      }
      else if (pending) void get().checkAccessRequest(key);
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
    ++selectSeq;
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
      pendingRequest: null,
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
    const key = get().tenantKey;
    if (!key || !get().token) return;
    let pending = accessRequestsInFlight.get(key);
    if (!pending) {
      pending = http
        .get<AccessMe>('/access/me')
        .then(access => {
          if (get().tenantKey === key && get().token) set({ access });
        })
        .catch(err => {
          if (err instanceof ApiError && err.status === 401) return;
          if (get().tenantKey === key && !get().access)
            setTimeout(() => void get().loadAccess(), 3000);
        })
        .finally(() => {
          accessRequestsInFlight.delete(key);
        });
      accessRequestsInFlight.set(key, pending);
    }
    return pending;
  },

  async login(token, session) {
    const key = get().tenantKey;
    if (!key) return;
    await get().loginFor(key, token, session);
  },

  async loginFor(tenant, token, session) {
    await secureStorage.set(sessionKey(tenant), {
      token,
      session,
    } satisfies StoredSession);
    const mySalas = [...new Set([...get().mySalas, tenant])];
    await saveMySalas(mySalas);
    await accessRequests.clear(tenant);
    set({ mySalas });
    if (get().tenantKey !== tenant) return;
    configureHttpClient({ token });
    set({
      token,
      session,
      access: null,
      authNotice: null,
      pendingRequest: null,
    });
    void get().loadAccess();
  },

  async logout({ notice, remote = true } = {}) {
    const key = get().tenantKey;
    const token = get().token;
    if (remote && token) {
      // Este celular deja de recibir los avisos de la sala y se libera la sesión única.
      const pushToken = await nativeApp.pushToken();
      if (pushToken)
        await http
          .post('/push/native/unsubscribe', { token: pushToken })
          .catch(() => undefined);
      await http.post('/auth/logout').catch(() => undefined);
    }
    if (key) {
      await secureStorage.remove(sessionKey(key));
      await preferences.remove(PREF_KEYS.pushRegistered(key));
      const mySalas = get().mySalas.filter(s => s !== key);
      await saveMySalas(mySalas);
      set({ mySalas });
    }
    configureHttpClient({ token: null });
    set({
      token: null,
      session: null,
      access: null,
      authNotice: notice ?? null,
    });
  },

  setPendingRequest(tenant, request) {
    if (get().tenantKey === tenant) set({ pendingRequest: request });
  },

  async forgetSala(tenant) {
    await secureStorage.remove(sessionKey(tenant));
    await preferences.remove(PREF_KEYS.pushRegistered(tenant));
    const mySalas = get().mySalas.filter(s => s !== tenant);
    await saveMySalas(mySalas);
    set({ mySalas });
    if (get().tenantKey === tenant) {
      configureHttpClient({ token: null });
      set({ token: null, session: null, access: null });
    }
  },

  async checkAccessRequest(tenant) {
    const result = await claimAccessRequest(tenant).catch(() => null);
    if (!result || result.status === 'PENDING') return result;
    get().setPendingRequest(tenant, null);
    if (result.status === 'APPROVED') {
      await get().loginFor(tenant, result.token, result.session);
      toast.success(
        `¡Tu acceso fue aprobado! Bienvenido, ${result.session.displayName}`,
        6000,
      );
    } else if (result.status === 'REJECTED') {
      toast.error(
        'El organizador no aprobó tu solicitud. Puedes volver a pedir acceso.',
        6000,
      );
    } else if (result.status === 'APPROVED_NO_ACCOUNT') {
      toast.info(
        'Tu acceso fue aprobado: el organizador te enviará tu PIN por WhatsApp.',
        8000,
      );
    }
    return result;
  },

  async checkAllAccessRequests() {
    const tenants = await accessRequests.pendingTenants();
    await Promise.all(tenants.map(t => get().checkAccessRequest(t)));
  },

  setAuthNotice: authNotice => set({ authNotice }),
  setReferralCode: referralCode => set({ referralCode }),

  patchSelf(patch) {
    const { session, token, tenantKey } = get();
    if (!session || !token || !tenantKey) return;
    const next = { ...session, ...patch };
    set({ session: next });
    void secureStorage.set(sessionKey(tenantKey), {
      token,
      session: next,
    } satisfies StoredSession);
  },

  async refreshSelf() {
    const { tenantKey, token } = get();
    if (!tenantKey || !token) return;
    try {
      const me = await http.get<Session>('/auth/me');
      if (get().tenantKey !== tenantKey || get().token !== token) return;
      get().patchSelf({
        displayName: me.displayName,
        avatarUrl: me.avatarUrl ?? null,
      });
    } catch {
      /* sin red o sesión cerrada: se queda lo guardado (401 lo maneja el cliente HTTP) */
    }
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
