import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { radius, space, useTheme } from '@/shared/theme/theme';
import { ToastHost } from '../organisms/ToastHost';

/** Plantilla de ingreso: marca arriba y tarjeta del formulario (entra con animación). */
export function AuthTemplate({
  hero,
  children,
  footer,
}: {
  hero: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const theme = useTheme();
  return (
    <LinearGradient
      colors={[theme.blue, theme.night, theme.night]}
      locations={[0, 0.45, 1]}
      style={styles.fill}
    >
      <SafeAreaView style={styles.fill}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.fill}
        >
          <ScrollView
            contentContainerStyle={styles.container}
            keyboardShouldPersistTaps="handled"
          >
            <Animated.View entering={FadeInDown.duration(500)}>
              {hero}
            </Animated.View>
            <Animated.View
              entering={FadeInDown.delay(120).duration(500)}
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.line },
              ]}
            >
              {children}
            </Animated.View>
            {footer ? <View style={styles.footer}>{footer}</View> : null}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
      <ToastHost />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: space.xl,
    gap: space.lg,
  },
  card: {
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: space.xl,
    gap: space.md,
  },
  footer: { alignItems: 'center' },
});
