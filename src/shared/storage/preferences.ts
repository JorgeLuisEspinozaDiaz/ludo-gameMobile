import AsyncStorage from '@react-native-async-storage/async-storage';

/** Preferencias no sensibles (última sala, avisos vistos…). */
export const preferences = {
  async get(key: string): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(key);
    } catch {
      return null;
    }
  },
  async set(key: string, value: string): Promise<void> {
    try {
      await AsyncStorage.setItem(key, value);
    } catch {
      /* solo en memoria */
    }
  },
  async remove(key: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(key);
    } catch {
      /* noop */
    }
  },
};

export const PREF_KEYS = {
  lastTenant: 'ludolive.last-tenant',
  notificationsAsked: 'ludolive.notifications-asked',
  /** La bienvenida del primer arranque ya se mostró. */
  welcomeSeen: 'ludolive.welcome-seen',
  /** Salas donde se entró con la cuenta global (se cierran al salir de la cuenta global). */
  globalSalas: 'ludolive.global-salas',
  attendanceSeen: (tenantId: string, userId: string) =>
    `ludolive.attendance-seen.${tenantId}.${userId}`,
  guestName: (tenant: string) => `ludolive.guest-name.${tenant}`,
  accessWatch: (tenant: string) => `ludolive.access-watch.${tenant}`,
  /** Salas donde este celular tiene cuenta (subdominios, JSON): "Mis salas" del menú. */
  mySalas: 'ludolive.my-salas',
  /** Token FCM ya registrado en cada sala (para no repetir el registro). */
  pushRegistered: (tenant: string) => `ludolive.push-registered.${tenant}`,
} as const;
