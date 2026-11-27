import { useEffect } from 'react';
import { AppState } from 'react-native';
import { RESULTS } from 'react-native-permissions';
import {
  readStoredSession,
  useSessionStore,
} from '@/auth/store/sessionStore';
import { http } from '@/shared/api/httpClient';
import { nativeApp } from '@/shared/native/nativeApp';
import { PREF_KEYS, preferences } from '@/shared/storage/preferences';
import { useNotificationPermission } from './useNotificationPermission';

/** Cada cuánto se renueva el registro aunque nada haya cambiado (el backend pudo perderlo). */
const RESYNC_MS = 12 * 60 * 60 * 1000;

let inFlight: Promise<void> | null = null;

/**
 * Registra este celular para los avisos push en TODAS las salas donde tiene cuenta ("Mis
 * salas"), no solo en la que está mirando. Cada sala usa su propia sesión guardada (Keychain).
 * Se repite si cambió el token FCM, si pasaron RESYNC_MS o si el registro anterior falló.
 */
export function syncPushSubscriptions(salas: string[]): Promise<void> {
  if (inFlight) return inFlight;
  inFlight = (async () => {
    const pushToken = await nativeApp.pushToken();
    if (!pushToken) return;
    for (const sala of salas) {
      const stored = await readStoredSession(sala);
      // Sin sesión guardada o cuenta de organizador (el staff no recibe estos avisos).
      if (!stored || stored.session.role !== 'USER') continue;
      const key = PREF_KEYS.pushRegistered(sala);
      const [savedToken, savedAt] = ((await preferences.get(key)) ?? '').split('|');
      if (savedToken === pushToken && Date.now() - Number(savedAt || 0) < RESYNC_MS)
        continue;
      try {
        await http.post(
          '/push/native/subscribe',
          { token: pushToken, platform: 'android' },
          { tenant: sala, token: stored.token },
        );
        await preferences.set(key, `${pushToken}|${Date.now()}`);
      } catch {
        // Sin red o sesión vencida en esa sala: se reintenta en el próximo arranque/regreso.
      }
    }
  })().finally(() => {
    inFlight = null;
  });
  return inFlight;
}

/**
 * Avisos push del en vivo (FCM): con el permiso concedido, mantiene registrado este celular en
 * cada sala donde el jugador tiene cuenta, para que lleguen "va a empezar" (con cuenta
 * regresiva) y "ya empezó" de todas sus salas, aunque la app esté cerrada.
 * Se sincroniza al abrir la app, al conceder el permiso, al entrar a una sala nueva y al volver
 * a la app. Al salir de una sala, `logout` borra el registro de esa sala.
 */
export function useNativePushRegistration() {
  const mySalas = useSessionStore(s => s.mySalas);
  const { status } = useNotificationPermission();
  const allowed = status === RESULTS.GRANTED || status === RESULTS.LIMITED;
  const salasKey = mySalas.join(',');

  useEffect(() => {
    if (!allowed || !salasKey) return;
    void syncPushSubscriptions(salasKey.split(','));
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active')
        void syncPushSubscriptions(useSessionStore.getState().mySalas);
    });
    return () => sub.remove();
  }, [allowed, salasKey]);
}
