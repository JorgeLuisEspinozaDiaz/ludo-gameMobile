import {
  Check,
  CircleAlert,
  Info,
  X,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeInUp,
  FadeOutUp,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { space } from '@/shared/theme/theme';
import { AppText, Icon } from '../atoms';
import { useToastStore, type ToastItem } from './toastStore';

/**
 * Tono de cada tipo de aviso. Colores fijos (no los de la paleta de la sala): la tarjeta es
 * clara en cualquier sala y el aviso se reconoce de un vistazo.
 */
const TONES: Record<
  ToastItem['kind'],
  { title: string; icon: LucideIcon; color: string; soft: string }
> = {
  success: { title: '¡Listo!', icon: Check, color: '#16a34a', soft: '#dcfce7' },
  error: {
    title: '¡Ups!',
    icon: CircleAlert,
    color: '#dc2626',
    soft: '#fee2e2',
  },
  info: { title: 'Aviso', icon: Info, color: '#2563eb', soft: '#dbeafe' },
};

/**
 * Organismo: pila de avisos que caen desde arriba con un rebote suave. Tarjeta clara con burbuja
 * de ícono, título amigable según el tipo, el texto y una barra con el tiempo que le queda.
 * Tocarla la cierra. Va UNA sola vez, en la raíz de la app: si se pone otro en una pantalla,
 * cada aviso se ve doble. Para bajar los avisos (p. ej. bajo la cabecera del en vivo) usa
 * `useToastOffset`.
 */
export function ToastHost() {
  const toasts = useToastStore(s => s.toasts);
  const offsetTop = useToastStore(s => s.offsetTop);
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
      {toasts.map(t => (
        <ToastCard key={t.id} toast={t} />
      ))}
    </View>
  );
}

function ToastCard({ toast: t }: { toast: ToastItem }) {
  const dismiss = useToastStore(s => s.dismiss);
  const tone = TONES[t.kind];
  const left = useSharedValue(1);

  useEffect(() => {
    left.value = 1;
    left.value = withTiming(0, { duration: t.ms, easing: Easing.linear });
  }, [left, t.ms, t.stamp]);

  const barStyle = useAnimatedStyle(() => ({ width: `${left.value * 100}%` }));

  return (
    <Animated.View
      entering={FadeInUp.springify().damping(14).stiffness(170)}
      exiting={FadeOutUp.duration(180)}
      layout={LinearTransition.springify().damping(18)}
      style={styles.slot}
    >
      <Pressable
        onPress={() => dismiss(t.id)}
        style={({ pressed }) => [
          styles.card,
          pressed && { transform: [{ scale: 0.98 }] },
        ]}
        accessibilityRole="alert"
        accessibilityLabel={`${tone.title} ${t.text}`}
        accessibilityHint="Toca para cerrar"
      >
        <View style={[styles.bubble, { backgroundColor: tone.soft }]}>
          <Icon icon={tone.icon} size={18} color={tone.color} />
        </View>
        <View style={styles.texts}>
          <AppText variant="bodyStrong" color={tone.color}>
            {tone.title}
          </AppText>
          <AppText variant="caption" color="#334155" style={styles.text}>
            {t.text}
          </AppText>
        </View>
        <Icon icon={X} size={14} color="#94a3b8" />
        <View style={styles.track}>
          <Animated.View
            style={[styles.bar, { backgroundColor: tone.color }, barStyle]}
          />
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  host: { alignItems: 'center', zIndex: 999, elevation: 999 },
  slot: { width: 340, maxWidth: '94%', marginBottom: space.xs + 2 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm + 2,
    borderRadius: 18,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(15,23,42,0.06)',
    paddingLeft: space.sm + 2,
    paddingRight: space.md,
    paddingTop: space.sm + 2,
    paddingBottom: space.sm + 5,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  bubble: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1, gap: 1 },
  text: { fontSize: 13, lineHeight: 18 },
  track: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 3,
    backgroundColor: 'rgba(15,23,42,0.06)',
  },
  bar: { height: 3, borderTopRightRadius: 2, borderBottomRightRadius: 2 },
});
