import { useCallback } from 'react';
import {
  checkNotifications,
  requestNotifications,
} from 'react-native-permissions';
import { usePermissionState } from '@/shared/permissions/usePermissionState';

/**
 * Permiso de notificaciones (Android 13+ POST_NOTIFICATIONS / iOS alert-sound-badge) con
 * react-native-permissions. Reutiliza el núcleo genérico de permisos.
 *
 *   const notifications = useNotificationPermission();
 *   if (!notifications.granted) await notifications.request();
 */
export function useNotificationPermission() {
  const checker = useCallback(
    () => checkNotifications().then(r => r.status),
    [],
  );
  const requester = useCallback(
    () =>
      requestNotifications(['alert', 'sound', 'badge'], {
        title: 'Avisos de la sala',
        message:
          'Te avisaremos cuando empiece el en vivo, ganes una ronda o te paguen un cobro.',
        buttonPositive: 'Permitir',
        buttonNegative: 'Ahora no',
      }).then(r => r.status),
    [],
  );
  return usePermissionState(checker, requester);
}
