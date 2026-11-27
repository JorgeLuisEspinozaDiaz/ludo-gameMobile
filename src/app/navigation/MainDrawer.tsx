import {
  createDrawerNavigator,
  type DrawerContentComponentProps,
} from '@react-navigation/drawer';
import { StyleSheet, View } from 'react-native';
import { useAccess, useSessionStore } from '@/auth';
import { AttendancePopup } from '@/backpack';
import {
  NotificationsScreen,
  useNativePushRegistration,
  useNotificationOnboarding,
} from '@/notifications';
import { PlayerDrawerContent } from '@/player-profile';
import { RewardsScreen } from '@/rewards';
import { RoomsFeedScreen } from '@/rooms-feed';
import { BASE_DOMAIN } from '@/shared/config/app.config';
import { useTheme } from '@/shared/theme/theme';
import { AppText, Button } from '@/shared/ui';
import { BackpackStack, RankingStack } from './stacks';
import type { DrawerParamList } from './types';

const Drawer = createDrawerNavigator<DrawerParamList>();

/** Contenido del menú: la mochila de la sala visible y "Mis salas" (fuera del componente, estable). */
const renderPlayerDrawer = (props: DrawerContentComponentProps) => (
  <PlayerDrawerContent {...props} />
);

/**
 * Menú lateral (izquierda, con el ícono de usuario) que envuelve el feed de salas. Las pantallas
 * de la cuenta (mochila, premios, ranking) solo existen si hay cuenta en la sala visible.
 */
export function MainDrawer() {
  const theme = useTheme();
  const { access, staff } = useAccess();
  const tenantKey = useSessionStore(s => s.tenantKey);
  const loggedIn = useSessionStore(s => !!s.session);
  const logout = useSessionStore(s => s.logout);
  const player = loggedIn && !!access && !staff;
  useNotificationOnboarding(player);
  // Con permiso de avisos, este celular queda registrado en TODAS las salas donde tiene
  // cuenta (no solo la visible): así avisan cuando programan o empiezan su en vivo.
  useNativePushRegistration();

  return (
    <>
      <Drawer.Navigator
        drawerContent={renderPlayerDrawer}
        backBehavior="initialRoute"
        screenOptions={{
          headerShown: false,
          drawerType: 'front',
          drawerPosition: 'left',
          drawerStyle: { backgroundColor: theme.night, width: 320 },
          overlayColor: 'rgba(0,0,0,0.6)',
          swipeEdgeWidth: 40,
        }}
      >
        <Drawer.Screen name="Feed" component={RoomsFeedScreen} />
        {player ? (
          <>
            <Drawer.Screen name="Backpack" component={BackpackStack} />
            <Drawer.Screen name="Rewards" component={RewardsScreen} />
            <Drawer.Screen name="Ranking" component={RankingStack} />
          </>
        ) : null}
        <Drawer.Screen name="Notifications" component={NotificationsScreen} />
      </Drawer.Navigator>
      {player ? <AttendancePopup /> : null}
      {/* App del jugador: el staff gestiona la sala desde el panel web (/staff). */}
      {loggedIn && staff ? (
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              alignItems: 'center',
              justifyContent: 'center',
              padding: 28,
              gap: 12,
              backgroundColor: theme.night,
            },
          ]}
        >
          <AppText variant="title" align="center">
            Cuenta de organizador
          </AppText>
          <AppText tone="muted" align="center">
            Esta app es para jugadores. Gestiona tu sala desde el panel web:
            https://{tenantKey}.{BASE_DOMAIN}/staff
          </AppText>
          <Button
            title="Salir de esta cuenta"
            variant="danger"
            onPress={() => void logout()}
          />
        </View>
      ) : null}
    </>
  );
}
