import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  AccessLinkScreen,
  PinLoginScreen,
  SelectRoomScreen,
  useSessionStore,
} from '@/auth';
import { FIXED_TENANT } from '@/shared/config/app.config';
import { useTheme } from '@/shared/theme/theme';
import { MainDrawer } from './MainDrawer';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

/**
 * Pila raíz (Native Stack, pantallas nativas): el flujo de la web App.tsx —
 * sala → PIN → sala en vivo—. Al cambiar la sesión, React Navigation cambia de rama solo.
 */
export function RootNavigator() {
  const theme = useTheme();
  const tenantKey = useSessionStore(s => s.tenantKey);
  const session = useSessionStore(s => s.session);
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'fade',
        contentStyle: { backgroundColor: theme.night },
      }}
    >
      {!tenantKey && !FIXED_TENANT ? (
        <Stack.Screen name="SelectRoom" component={SelectRoomScreen} />
      ) : !session ? (
        <Stack.Screen
          name="PinLogin"
          component={PinLoginScreen}
          options={{ animation: 'slide_from_right' }}
        />
      ) : (
        <Stack.Screen
          name="Main"
          component={MainDrawer}
          options={{ animation: 'fade_from_bottom' }}
        />
      )}
      <Stack.Screen
        name="AccessLink"
        component={AccessLinkScreen}
        options={{ presentation: 'transparentModal', animation: 'fade' }}
      />
    </Stack.Navigator>
  );
}
