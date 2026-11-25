import { useEffect } from 'react';
import { RESULTS } from 'react-native-permissions';
import { PREF_KEYS, preferences } from '@/shared/storage/preferences';
import { useNotificationPermission } from './useNotificationPermission';

/**
 * Pide el permiso de avisos UNA vez, la primera vez que el jugador entra a la sala (no en el
 * arranque en frío). Después solo se gestiona desde el menú → Notificaciones.
 */
export function useNotificationOnboarding(enabled: boolean) {
  const permission = useNotificationPermission();
  const { status, request } = permission;
  useEffect(() => {
    if (!enabled || status !== RESULTS.DENIED) return;
    let cancelled = false;
    const t = setTimeout(() => {
      void preferences.get(PREF_KEYS.notificationsAsked).then(asked => {
        if (asked || cancelled) return;
        void preferences.set(PREF_KEYS.notificationsAsked, '1');
        void request();
      });
    }, 1500);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [enabled, status, request]);
  return permission;
}
