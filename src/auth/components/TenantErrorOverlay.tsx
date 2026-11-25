import { Hand, RefreshCw, WifiOff } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { FIXED_TENANT } from '@/shared/config/app.config';
import { space, useTheme } from '@/shared/theme/theme';
import { AppText, Button, Icon } from '@/shared/ui';
import { useSessionStore } from '../store/sessionStore';

/** Sala no encontrada / suspendida / IP bloqueada (TenantNotFoundPage de la web). */
export function TenantErrorOverlay() {
  const theme = useTheme();
  const error = useSessionStore(s => s.tenantError);
  const tenantKey = useSessionStore(s => s.tenantKey);
  if (!error) return null;
  const blocked = error.code === 'IP_BLOCKED';
  return (
    <Animated.View
      entering={FadeIn}
      style={[
        StyleSheet.absoluteFill,
        styles.wrap,
        { backgroundColor: theme.night },
      ]}
    >
      <Icon icon={blocked ? Hand : WifiOff} size={56} color={theme.goldLight} />
      <AppText variant="title" align="center">
        {blocked
          ? 'Acceso restringido'
          : error.code === 'TENANT_SUSPENDED'
          ? 'Sala suspendida'
          : 'Sala no disponible'}
      </AppText>
      <AppText tone="muted" align="center">
        {error.message}
      </AppText>
      {tenantKey ? (
        <AppText variant="caption" tone="faint">
          Sala: {tenantKey}
        </AppText>
      ) : null}
      <View style={styles.actions}>
        {!blocked ? (
          <Button
            title="Reintentar"
            icon={RefreshCw}
            onPress={() => {
              useSessionStore.setState({ tenantError: null });
              void useSessionStore.getState().loadTenant();
            }}
          />
        ) : null}
        {!FIXED_TENANT ? (
          <Button
            title="Elegir otra sala"
            variant="ghost"
            onPress={() => void useSessionStore.getState().leaveTenant()}
          />
        ) : null}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    zIndex: 1000,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.xxl,
    gap: space.sm,
  },
  actions: { alignSelf: 'stretch', gap: space.sm, marginTop: space.md },
});
