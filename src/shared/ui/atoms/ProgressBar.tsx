import { useEffect } from 'react';
import { View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

/** Átomo de barra de progreso: el avance se anima al cambiar (Reanimated). */
export function ProgressBar({
  value,
  color,
  height = 8,
  track = 'rgba(0,0,0,0.35)',
}: {
  value: number;
  color: string | [string, string];
  height?: number;
  track?: string;
}) {
  const pct = useSharedValue(0);
  useEffect(() => {
    pct.value = withTiming(Math.max(0, Math.min(100, value)), {
      duration: 700,
    });
  }, [value, pct]);
  const fill = useAnimatedStyle(() => ({ width: `${pct.value}%` }));
  const colors: [string, string] = Array.isArray(color)
    ? color
    : [color, color];
  return (
    <View
      style={{
        height,
        borderRadius: height,
        backgroundColor: track,
        overflow: 'hidden',
      }}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(value) }}
    >
      <Animated.View
        style={[
          { height: '100%', borderRadius: height, overflow: 'hidden' },
          fill,
        ]}
      >
        <LinearGradient
          colors={colors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{ flex: 1 }}
        />
      </Animated.View>
    </View>
  );
}
