import { CircleAlert, CircleCheck, Info } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  FadeInUp,
  FadeOutUp,
  LinearTransition,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { mix, radius, space, useTheme } from '@/shared/theme/theme';
import { AppText, Icon } from '../atoms';
import { useToastStore } from './toastStore';

/**
 * Organismo: pila de avisos que caen desde arriba (entrada/salida con Reanimated).
 * Va UNA sola vez, en la raíz de la app: si se pone otro en una pantalla, cada aviso se ve
 * doble. Para bajar los avisos (p. ej. bajo la cabecera del en vivo) usa `useToastOffset`.
 */
export function ToastHost() {
  const toasts = useToastStore(s => s.toasts);
  const offsetTop = useToastStore(s => s.offsetTop);
  const dismiss = useToastStore(s => s.dismiss);
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      pointerEvents="box-none"
      style={[
        StyleSheet.absoluteFill,
        styles.host,
        { paddingTop: insets.top + space.sm + offsetTop },
      ]}
    >
      {toasts.map(t => {
        const color =
          t.kind === 'success'
            ? theme.green
            : t.kind === 'error'
            ? theme.red
            : theme.neon;
        return (
          <Animated.View
            key={t.id}
            entering={FadeInUp.duration(220)}
            exiting={FadeOutUp.duration(200)}
            layout={LinearTransition}
          >
            <Pressable
              onPress={() => dismiss(t.id)}
              style={[
                styles.toast,
                {
                  borderColor: color,
                  backgroundColor: mix(theme.surface, '#000000', 0.25),
                },
              ]}
              accessibilityRole="alert"
            >
              <Icon
                icon={
                  t.kind === 'success'
                    ? CircleCheck
                    : t.kind === 'error'
                    ? CircleAlert
                    : Info
                }
                size={18}
                color={color}
              />
              <AppText variant="caption" color="#fff" style={styles.text}>
                {t.text}
              </AppText>
            </Pressable>
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  host: { alignItems: 'center', zIndex: 999, elevation: 999 },
  toast: {
    width: 340,
    maxWidth: '94%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    borderRadius: radius.md + 2,
    borderWidth: 1,
    paddingHorizontal: space.md,
    paddingVertical: space.sm + 2,
    marginBottom: space.xs + 2,
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  text: { flex: 1, fontSize: 13, lineHeight: 18 },
});
