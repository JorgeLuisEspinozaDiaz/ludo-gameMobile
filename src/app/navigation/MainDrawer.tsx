import {
  createDrawerNavigator,
  type DrawerContentComponentProps,
} from '@react-navigation/drawer';
import { ActivityIndicator, View } from 'react-native';
import { useAccess, useSessionStore } from '@/auth';
import { AttendancePopup } from '@/backpack';
import {
  NotificationsScreen,
  useNotificationOnboarding,
} from '@/notifications';
import { PlayerDrawerContent } from '@/player-profile';
import { useTheme } from '@/shared/theme/theme';
import { AppText, Button } from '@/shared/ui';
import { MainTabs } from './MainTabs';
import type { DrawerParamList } from './types';

const Drawer = createDrawerNavigator<DrawerParamList>();

/** Contenido del menú: la información del jugador (fuera del componente, estable entre renders). */
const renderPlayerDrawer = (props: DrawerContentComponentProps) => (
  <PlayerDrawerContent {...props} />
);

/**
 * Zona del jugador con sesión: Drawer (menú con su información) que envuelve las pestañas.
 * Espera los permisos del plan (/access/me) igual que la web antes de mostrar la sala.
 */
export function MainDrawer() {
  const theme = useTheme();
  const { access, staff } = useAccess();
  const tenant = useSessionStore(s => s.tenant);
  const logout = useSessionStore(s => s.logout);
  useNotificationOnboarding(Boolean(access && !staff));

  if (!access) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          backgroundColor: theme.night,
        }}
      >
        <ActivityIndicator color={theme.goldLight} />
        <AppText tone="muted">Cargando permisos…</AppText>
      </View>
    );
  }
  // App del jugador: el staff gestiona la sala desde el panel web (/staff).
  if (staff) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          padding: 28,
          gap: 12,
          backgroundColor: theme.night,
        }}
      >
        <AppText variant="title" align="center">
          Cuenta de organizador
        </AppText>
        <AppText tone="muted" align="center">
          Esta app es para jugadores. Gestiona tu sala desde el panel web:
          https://{tenant?.subdomain}.remcode.pe/staff
        </AppText>
        <Button title="Salir" variant="danger" onPress={() => void logout()} />
      </View>
    );
  }

  return (
    <>
      <Drawer.Navigator
        drawerContent={renderPlayerDrawer}
        screenOptions={{
          headerShown: false,
          drawerType: 'front',
          drawerStyle: { backgroundColor: theme.night, width: 320 },
          overlayColor: 'rgba(0,0,0,0.6)',
          swipeEdgeWidth: 40,
        }}
      >
        <Drawer.Screen name="Home" component={MainTabs} />
        <Drawer.Screen name="Notifications" component={NotificationsScreen} />
      </Drawer.Navigator>
      <AttendancePopup />
    </>
  );
}
