import { useEffect } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

/**
 * Piezas livianas para celebraciones (TOP 1, ganadores): cada una usa 1 valor animado en el hilo
 * de UI, sin imágenes ni librerías extra. Pensadas para verse bien sin gastar batería.
 */

/** Halo que "respira" detrás de un ícono. */
export function PulseHalo({
  size,
  color,
  style,
}: {
  size: number;
  color: string;
  style?: ViewStyle;
}) {
  const v = useSharedValue(0);
  useEffect(() => {
    v.value = withRepeat(
      withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
    return () => cancelAnimation(v);
  }, [v]);
  const anim = useAnimatedStyle(() => ({
    opacity: 0.5 - v.value * 0.35,
    transform: [{ scale: 1 + v.value * 0.35 }],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        },
        style,
        anim,
      ]}
    />
  );
}

/** Destello que cruza la tarjeta una vez (efecto "metal pulido"). */
export function Shimmer({ delay = 250 }: { delay?: number }) {
  const v = useSharedValue(0);
  useEffect(() => {
    v.value = withDelay(
      delay,
      withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.cubic) }),
    );
    return () => cancelAnimation(v);
  }, [v, delay]);
  const anim = useAnimatedStyle(() => ({
    opacity: v.value > 0 && v.value < 1 ? 1 : 0,
    transform: [{ translateX: -120 + v.value * 560 }, { rotate: '20deg' }],
  }));
  return <Animated.View pointerEvents="none" style={[styles.shimmer, anim]} />;
}

/** Barra fina que se vacía: cuánto falta para que el aviso se cierre solo. */
export function TimerBar({ ms, color }: { ms: number; color: string }) {
  const v = useSharedValue(1);
  useEffect(() => {
    v.value = withTiming(0, { duration: ms, easing: Easing.linear });
    return () => cancelAnimation(v);
  }, [v, ms]);
  const anim = useAnimatedStyle(() => ({ transform: [{ scaleX: v.value }] }));
  return (
    <View style={styles.timerTrack} pointerEvents="none">
      <Animated.View
        style={[styles.timerFill, { backgroundColor: color }, anim]}
      />
    </View>
  );
}

const CONFETTI_COLORS = [
  '#ffd95a',
  '#f5b70a',
  '#10d48e',
  '#3d8bff',
  '#ff3d6e',
  '#a78bfa',
  '#4fe0ff',
];

function Piece({
  i,
  count,
  width,
  height,
  progress,
}: {
  i: number;
  count: number;
  width: number;
  height: number;
  progress: SharedValue<number>;
}) {
  // Posición y giro "aleatorios" pero estables (derivados del índice).
  const startX = ((i + 0.5) / count) * width;
  const drift = ((i * 37) % 23) - 11;
  const fall = height * (0.55 + ((i * 13) % 7) / 14);
  const spin = (i % 2 ? 1 : -1) * (360 + ((i * 53) % 360));
  const delay = ((i * 29) % 10) / 40;
  const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
  const anim = useAnimatedStyle(() => {
    const p = Math.min(1, Math.max(0, (progress.value - delay) / (1 - delay)));
    return {
      opacity: p <= 0 ? 0 : p > 0.8 ? (1 - p) * 5 : 1,
      transform: [
        { translateX: startX + Math.sin(p * Math.PI * 2) * drift },
        { translateY: -12 + p * fall },
        { rotate: `${p * spin}deg` },
      ],
    };
  });
  return (
    <Animated.View
      style={[
        styles.piece,
        { backgroundColor: color, width: i % 3 ? 7 : 5, height: i % 3 ? 11 : 5 },
        anim,
      ]}
    />
  );
}

/** Lluvia de papelitos UNA vez (≈1,8 s). Solo para "¡ganaste!". */
export function Confetti({
  width,
  height,
  count = 18,
}: {
  width: number;
  height: number;
  count?: number;
}) {
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withTiming(1, {
      duration: 1800,
      easing: Easing.out(Easing.quad),
    });
    return () => cancelAnimation(progress);
  }, [progress]);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {Array.from({ length: count }, (_, i) => (
        <Piece
          key={i}
          i={i}
          count={count}
          width={width}
          height={height}
          progress={progress}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  shimmer: {
    position: 'absolute',
    top: -40,
    bottom: -40,
    width: 46,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  timerTrack: {
    height: 3,
    borderRadius: 2,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  timerFill: { flex: 1, borderRadius: 2, transformOrigin: 'left' },
  piece: { position: 'absolute', top: 0, left: 0, borderRadius: 1.5 },
});
