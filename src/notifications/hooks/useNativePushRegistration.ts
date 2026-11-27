import { useEffect } from 'react';
import { RESULTS } from 'react-native-permissions';
import { useSessionStore } from '@/auth/store/sessionStore';
import { http } from '@/shared/api/httpClient';
import { nativeApp } from '@/shared/native/nativeApp';
import { PREF_KEYS, preferences } from '@/shared/storage/preferences';
import { useNotificationPermission } from './useNotificationPermission';

/**
 * Avisos push del en vivo (FCM): con el permiso concedido, este celular se registra en la sala
 * visible si tiene cuenta en ella. Así solo llegan avisos ("va a empezar" con cuenta regresiva,
 * "ya empezó") de las salas donde el jugador está registrado. Al salir de la sala se borra.
 */
export function useNativePushRegistration(enabled: boolean) {
  const tenantKey = useSessionStore(s => s.tenantKey);
  const token = useSessionStore(s => s.token);
  const { status } = useNotificationPermission();

  useEffect(() => {
    if (!enabled || !tenantKey || !token) return;
    if (status !== RESULTS.GRANTED && status !== RESULTS.LIMITED) return;
    let cancelled = false;
    void (async () => {
      const pushToken = await nativeApp.pushToken();
      if (!pushToken || cancelled) return;
      // Ya registrado este mismo token en esta sala: nada que hacer.
      if ((await preferences.get(PREF_KEYS.pushRegistered(tenantKey))) === pushToken)
        return;
      // Sala y token fijos: si el jugador desliza a otra sala mientras tanto, no se mezcla.
      await http.post(
        '/push/native/subscribe',
        { token: pushToken, platform: 'android' },
        { tenant: tenantKey, token },
      );
      if (!cancelled)
        await preferences.set(PREF_KEYS.pushRegistered(tenantKey), pushToken);
    })().catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [enabled, tenantKey, token, status]);
}
