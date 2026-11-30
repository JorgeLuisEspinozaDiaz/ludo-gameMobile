import { NativeModules, Platform } from 'react-native';

/**
 * Lector de avisos de Yape del celular del dueño (android/.../yape/). Lee SOLO las notificaciones
 * de pago recibido de la app de Yape y las manda al servidor, que aprueba sola la recarga cuyo
 * monto y código de seguridad coinciden. Solo Android; en un APK anterior `supported` es false.
 */
export interface YapeSeen {
  key: string;
  text: string;
  postedAt: string;
  /** PENDING (por enviar) · MATCHED · UNMATCHED · AMBIGUOUS · IGNORED · DROPPED */
  status: string;
}

export interface YapeListenerStatus {
  supported: boolean;
  /** Acceso a notificaciones concedido a LudoLive. */
  permission: boolean;
  enabled: boolean;
  /** Hay sesión de dueño cargada en el lector. */
  configured: boolean;
  queued: number;
  lastError: string | null;
  lastOkAt: number;
  /** Android tiene el lector conectado ahora mismo. */
  connected: boolean;
  /** Aviso fijo activo: la app no se congela en segundo plano. */
  keepAlive: boolean;
  /** Último aviso de Yape (cualquiera) que vio el lector; 0 = ninguno. */
  lastYapeAt: number;
  lastConnectedAt: number;
  sdk: number;
  recent: YapeSeen[];
}

interface Native {
  status(): Promise<Omit<YapeListenerStatus, 'supported'>>;
  configure(token: string, origins: string[]): Promise<boolean>;
  setEnabled(on: boolean): Promise<boolean>;
  clear(): Promise<boolean>;
  flush(): Promise<number>;
  openPermissionSettings(): Promise<boolean>;
  openAppSettings(): Promise<boolean>;
}

const native: Native | undefined = Platform.OS === 'android' ? NativeModules.LudoYape : undefined;

const UNSUPPORTED: YapeListenerStatus = {
  supported: false,
  permission: false,
  enabled: false,
  configured: false,
  queued: 0,
  lastError: null,
  lastOkAt: 0,
  connected: false,
  keepAlive: false,
  lastYapeAt: 0,
  lastConnectedAt: 0,
  sdk: 0,
  recent: [],
};

export const yapeListener = {
  supported: !!native,
  async status(): Promise<YapeListenerStatus> {
    if (!native) return UNSUPPORTED;
    try {
      const s = await native.status();
      return {
        ...s,
        supported: true,
        lastError: s.lastError ?? null,
        recent: s.recent ?? [],
        connected: s.connected ?? false,
        keepAlive: s.keepAlive ?? false,
        lastYapeAt: s.lastYapeAt ?? 0,
        lastConnectedAt: s.lastConnectedAt ?? 0,
      };
    } catch {
      return UNSUPPORTED;
    }
  },
  async configure(token: string, origins: string[]) {
    await native?.configure(token, origins).catch(() => false);
  },
  async setEnabled(on: boolean) {
    await native?.setEnabled(on).catch(() => false);
  },
  async clear() {
    await native?.clear().catch(() => false);
  },
  async flush(): Promise<number> {
    return (await native?.flush().catch(() => 0)) ?? 0;
  },
  openPermissionSettings: () => native?.openPermissionSettings().catch(() => false) ?? Promise.resolve(false),
  openAppSettings: () => native?.openAppSettings().catch(() => false) ?? Promise.resolve(false),
};
