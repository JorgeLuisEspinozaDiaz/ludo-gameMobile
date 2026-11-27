import { NativeModules, Platform } from 'react-native';

/**
 * Puente con el código nativo propio de la app (android/.../LudoNativeModule.kt):
 *  - el splash nativo se mantiene hasta que el feed tiene sus salas (`hideSplash`);
 *  - el token FCM del celular para los avisos del en vivo (`getPushToken`). Sin Firebase
 *    configurado (falta google-services.json) devuelve null y la app sigue sin avisos.
 */
interface LudoNativeModule {
  hideSplash(): void;
  getPushToken(): Promise<string | null>;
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
};
