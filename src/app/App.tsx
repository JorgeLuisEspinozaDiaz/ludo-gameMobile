import {
  DarkTheme,
  NavigationContainer,
  type Theme as NavTheme,
} from '@react-navigation/native';
import { QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';
import { ActivityIndicator, StatusBar, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { TenantErrorOverlay, useSessionStore } from '@/auth';
import { WelcomeScreen, useWelcomeStore } from '@/onboarding';
import { useOwnerSession } from '@/owner';
import {
  bindQueryFocusToAppState,
  queryClient,
} from '@/shared/api/queryClient';
import { useTheme } from '@/shared/theme/theme';
import { AppText, PortalHost, ToastHost } from '@/shared/ui';
import { linking } from './navigation/linking';
import { RootNavigator } from './navigation/RootNavigator';
import { useRealtimeSession } from './realtime/useRealtimeSession';

/** Conexión en tiempo real ligada a la sesión (vive mientras la app está abierta). */
function RealtimeBridge() {
  useRealtimeSession();
  // Sesión de cuenta global (corona): avisos push y contadores.
  useOwnerSession();
  return null;
}

function AppContent() {
  const theme = useTheme();
  const booting = useSessionStore(s => s.booting);
  const welcome = useWelcomeStore(s => s.status);

  useEffect(() => {
    void useWelcomeStore.getState().load();
    void useSessionStore.getState().boot();
    return bindQueryFocusToAppState();
  }, []);

  // Tema de React Navigation con la paleta de la sala.
  const navTheme = useMemo<NavTheme>(
    () => ({
      ...DarkTheme,
      colors: {
        ...DarkTheme.colors,
        background: theme.night,
        card: theme.surface,
        border: theme.line,
        primary: theme.gold,
        text: theme.text,
        notification: theme.red,
      },
    }),
    [theme],
  );

  if (booting) {
    return (
      <View style={[styles.boot, { backgroundColor: theme.night }]}>
        <ActivityIndicator color={theme.goldLight} />
        <AppText tone="muted">Abriendo…</AppText>
      </View>
    );
  }

  return (
    <>
      <NavigationContainer theme={navTheme} linking={linking}>
        <RootNavigator />
      </NavigationContainer>
      <RealtimeBridge />
      {/* Hojas (BottomSheet) encima de todo, en la ventana principal (ver Portal). */}
      <PortalHost />
      <TenantErrorOverlay />
      {/* Primer arranque: bienvenida encima del feed (el feed espera a que termine). */}
      {welcome === 'show' ? <WelcomeScreen /> : null}
      <ToastHost />
    </>
  );
}

/**
 * Raíz de la app: gestos (Gesture Handler), áreas seguras, React Query (API) y navegación.
 * El estado global vive en stores de Zustand por dominio (auth, board, backpack…).
 */
export default function App() {
  return (
    <GestureHandlerRootView style={styles.fill}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <StatusBar barStyle="light-content" />
          <AppContent />
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  boot: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
});
