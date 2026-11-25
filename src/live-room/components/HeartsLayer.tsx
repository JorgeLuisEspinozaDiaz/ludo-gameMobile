import { Heart } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

const COLORS = ['#fe2c55', '#fe2c55', '#ff3b5c', '#ff6b81', '#e8173f'];

export interface FloatingHeartData {
  id: number;
  x: number;
  size: number;
  dx: number;
  dur: number;
  color: string;
}

/** Corazones que suben balanceándose (me gusta), animados en el hilo de UI. */
export function useHearts() {
  const [hearts, setHearts] = useState<FloatingHeartData[]>([]);
  const spawn = useCallback((count: number) => {
    const base = Date.now() + Math.random();
    const batch = Array.from({ length: count }, (_, i) => ({
      id: base + i,
      x: 10 + Math.random() * 50,
      size: 22 + Math.random() * 16,
      dx: (Math.random() - 0.5) * 70,
      dur: 1600 + Math.random() * 800,
      color: COLORS[Math.floor(Math.random() * COLORS.length)]!,
    }));
    setHearts(h => [...h, ...batch].slice(-30));
  }, []);
  const remove = useCallback(
    (id: number) => setHearts(h => h.filter(x => x.id !== id)),
    [],
  );
  return { hearts, spawn, remove };
}

export function HeartsLayer({
  hearts,
  onDone,
}: {
  hearts: FloatingHeartData[];
  onDone: (id: number) => void;
}) {
  return (
    <View pointerEvents="none" style={styles.layer}>
      {hearts.map(h => (
        <FloatingHeart key={h.id} heart={h} onDone={onDone} />
      ))}
    </View>
  );
}

function FloatingHeart({
  heart,
  onDone,
}: {
  heart: FloatingHeartData;
  onDone: (id: number) => void;
}) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withTiming(
      1,
      { duration: heart.dur, easing: Easing.out(Easing.quad) },
      finished => {
        if (finished) scheduleOnRN(onDone, heart.id);
      },
    );
  }, [t, heart, onDone]);
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(t.value, [0, 0.7, 1], [1, 0.9, 0]),
    transform: [
      { translateY: interpolate(t.value, [0, 1], [0, -320]) },
      {
        translateX: interpolate(
          t.value,
          [0, 0.5, 1],
          [0, heart.dx, heart.dx * 0.4],
        ),
      },
      { scale: interpolate(t.value, [0, 0.15, 1], [0.4, 1, 0.9]) },
    ],
  }));
  return (
    <Animated.View style={[styles.heart, { left: `${heart.x}%` }, style]}>
      <Heart size={heart.size} color={heart.color} fill={heart.color} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  layer: {
    position: 'absolute',
    right: 0,
    bottom: 140,
    width: 96,
    height: '55%',
    overflow: 'hidden',
  },
  heart: { position: 'absolute', bottom: 0 },
});
