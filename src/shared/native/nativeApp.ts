import { NativeModules, Platform } from 'react-native';

/**
 * Puente con el código nativo propio de la app (android/.../LudoNativeModule.kt):
 *  - el splash nativo se mantiene hasta que el feed tiene sus salas (`hideSplash`);
 *  - el token FCM del celular para los avisos del en vivo (`getPushToken`). Sin Firebase
 *    configurado (falta google-services.json) devuelve null y la app sigue sin avisos;
 *  - la foto de perfil (`pickAvatar`): galería del sistema, recorte cuadrado y JPEG en caché.
 */
interface LudoNativeModule {
  hideSplash(): void;
  getPushToken(): Promise<string | null>;
  pickAvatar(size: number): Promise<string | null>;
  testLiveNotification(): Promise<boolean>;
  giftVideos(): Promise<string[]>;
}

const native: Partial<LudoNativeModule> | undefined = NativeModules.LudoNative;

export const nativeApp = {
  hideSplash() {
    native?.hideSplash?.();
  },
  async pushToken(): Promise<string | null> {
    if (Platform.OS !== 'android' || !native?.getPushToken) return null;
    try {
      return (await native.getPushToken()) ?? null;
    } catch {
      return null;
    }
  },
  /**
   * Aviso "en vivo" de prueba (mismo canal y sonido que los reales). false = notificaciones
   * apagadas; null = esta instalación no lo trae (APK anterior).
   */
  async testLiveNotification(): Promise<boolean | null> {
    if (Platform.OS !== 'android' || !native?.testLiveNotification) return null;
    try {
      return await native.testLiveNotification();
    } catch {
      return null;
    }
  },
  /** Regalos con video en la app (assets/gifts/<id>.mp4); [] si el módulo no existe. */
  async giftVideos(): Promise<string[]> {
    if (!native?.giftVideos) return [];
    try {
      return (await native.giftVideos()) ?? [];
    } catch {
      return [];
    }
  },
  /** URI file:// de la foto elegida (cuadrada, `size` px) o null si se canceló. Lanza si falla. */
  async pickAvatar(size = 512): Promise<string | null> {
    if (!native?.pickAvatar)
      throw new Error('Actualiza la app para poder subir tu foto');
    return (await native.pickAvatar(size)) ?? null;
  },
};
