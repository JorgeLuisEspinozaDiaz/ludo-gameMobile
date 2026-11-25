import { Bell, BellOff, BellRing } from 'lucide-react-native';
import { View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { space, useTheme } from '@/shared/theme/theme';
import { AppText, Button, Icon, Surface } from '@/shared/ui';
import { useNotificationPermission } from '../hooks/useNotificationPermission';

/** Tarjeta con el estado del permiso de notificaciones y el botón para concederlo. */
export function NotificationPermissionCard({
  compact = false,
}: {
  compact?: boolean;
}) {
  const theme = useTheme();
  const permission = useNotificationPermission();
  const icon = permission.granted
    ? BellRing
    : permission.blocked
    ? BellOff
    : Bell;
  const color = permission.granted
    ? theme.green
    : permission.blocked
    ? theme.red
    : theme.goldLight;
  const text = permission.granted
    ? 'Avisos activados: te enteras al instante de lo importante de la sala.'
    : permission.blocked
    ? 'Bloqueaste los avisos. Actívalos en los Ajustes del teléfono.'
    : permission.unavailable
    ? 'Este dispositivo no permite avisos.'
    : 'Activa los avisos para no perderte el inicio del en vivo ni tus premios.';

  return (
    <Animated.View entering={FadeIn}>
      <Surface tint={color} style={{ gap: space.sm }}>
        <View
          style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}
        >
          <Icon icon={icon} size={18} color={color} />
          <AppText variant="bodyStrong" style={{ flex: 1 }}>
            Notificaciones
          </AppText>
          <AppText variant="label" color={color}>
            {permission.granted
              ? 'ACTIVAS'
              : permission.blocked
              ? 'BLOQUEADAS'
              : permission.status === null
              ? '…'
              : 'APAGADAS'}
          </AppText>
        </View>
        {!compact || !permission.granted ? (
          <AppText variant="caption" tone="muted">
            {text}
          </AppText>
        ) : null}
        {!permission.granted &&
        !permission.unavailable &&
        permission.status !== null ? (
          <Button
            size="sm"
            variant={permission.blocked ? 'ghost' : 'gold'}
            icon={Bell}
            title={permission.blocked ? 'Abrir Ajustes' : 'Permitir avisos'}
            onPress={() => void permission.request()}
          />
        ) : null}
      </Surface>
    </Animated.View>
  );
}
