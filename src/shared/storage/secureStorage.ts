import * as Keychain from 'react-native-keychain';

/**
 * Datos sensibles (token de sesión) en el almacén cifrado del sistema: Keychain en iOS y
 * Keystore en Android. Un servicio por clave, así cada sala guarda su propia sesión.
 */
const service = (key: string) =>
  `ludolive.${key.replace(/[^a-z0-9._-]/gi, '_')}`;

export const secureStorage = {
  async get<T>(key: string): Promise<T | null> {
    try {
      const result = await Keychain.getGenericPassword({
        service: service(key),
      });
      return result ? (JSON.parse(result.password) as T) : null;
    } catch {
      return null;
    }
  },
  async set(key: string, value: unknown): Promise<void> {
    try {
      await Keychain.setGenericPassword('ludolive', JSON.stringify(value), {
        service: service(key),
      });
    } catch {
      /* sin almacén seguro: el dato vive solo mientras la app está abierta */
    }
  },
  async remove(key: string): Promise<void> {
    try {
      await Keychain.resetGenericPassword({ service: service(key) });
    } catch {
      /* nada que borrar */
    }
  },
};
