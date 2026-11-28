import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AccessLinkScreen } from '@/auth';
import { SalaLinkScreen } from '@/rooms-feed';
import { OwnerPanelScreen } from '@/owner';
import { useTheme } from '@/shared/theme/theme';
import { MainDrawer } from './MainDrawer';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

/**
 * Pila raíz (Native Stack): la app abre siempre en el feed de salas (dentro del menú lateral).
 * Ya no hay "Elige tu sala" ni pantalla de PIN: el PIN se pide en el modal Jugar de cada sala.
 */
export function RootNavigator() {
  const theme = useTheme();
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'fade',
        contentStyle: { backgroundColor: theme.night },
      }}
    >
      <Stack.Screen name="Main" component={MainDrawer} />
      <Stack.Screen
        name="AccessLink"
        component={AccessLinkScreen}
        options={{ presentation: 'transparentModal', animation: 'fade' }}
      />
      <Stack.Screen
        name="SalaLink"
        component={SalaLinkScreen}
        options={{ presentation: 'transparentModal', animation: 'none' }}
      />
      <Stack.Screen
        name="Owner"
        component={OwnerPanelScreen}
        options={{ animation: 'slide_from_right' }}
      />
    </Stack.Navigator>
  );
}
