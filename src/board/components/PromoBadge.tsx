import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { radius, useTheme } from '@/shared/theme/theme';
import { AppText } from '@/shared/ui';

/** Una vuelta completa al recuadro del color. */
const LAP_MS = 3600;

/**
 * Badge de promo (×N) que da vueltas sobre el borde del recuadro del color, como una luz que lo
 * recorre. Va dentro de un contenedor del mismo tamaño que el recuadro (`width` × `height`);
 * `phase` (0–1) desfasa cada columna para que las promos se muevan en ola.
 */
export function PromoBadge({
  multiplier,
  width,
  height,
  phase = 0,
}: {
  multiplier: number;
  width: number;
  height: number;
  phase?: number;
}) {
  const theme = useTheme();
  const t = useSharedValue(0);
  const [badge, setBadge] = useState({ w: 22, h: 14 });

  useEffect(() => {
    t.value = 0;
    t.value = withRepeat(
      withTiming(1, { duration: LAP_MS, easing: Easing.linear }),
      -1,
      false,
    );
    return () => cancelAnimation(t);
  }, [t]);

  const style = useAnimatedStyle(() => {
    // El centro del badge recorre el borde; a los costados se mete un poco para no tapar la
    // columna vecina.
    const left = badge.w / 2 - 2;
    const right = Math.max(left, width - badge.w / 2 + 2);
    const w = right - left;
    const h = height;
    const perimeter = 2 * (w + h);
    const d = ((((t.value + phase) % 1) + 1) % 1) * perimeter;
    let x: number;
    let y: number;
    if (d < w) {
      x = left + d;
      y = 0;
    } else if (d < w + h) {
      x = right;
      y = d - w;
    } else if (d < 2 * w + h) {
      x = right - (d - w - h);
      y = h;
    } else {
      x = left;
      y = h - (d - 2 * w - h);
    }
    return {
      transform: [
        { translateX: x - badge.w / 2 },
        { translateY: y - badge.h / 2 },
      ],
    };
  });

  if (!width || !height) return null;
  return (
    <Animated.View
      pointerEvents="none"
      onLayout={e => {
        const { width: w, height: h } = e.nativeEvent.layout;
        if (w !== badge.w || h !== badge.h) setBadge({ w, h });
      }}
      style={[
        styles.badge,
        { backgroundColor: theme.gold, borderColor: theme.night },
        style,
      ]}
    >
      <AppText variant="micro" color={theme.onAccent} style={styles.text}>
        ×{multiplier}
      </AppText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    top: 0,
    left: 0,
    minWidth: 20,
    alignItems: 'center',
    paddingHorizontal: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    elevation: 3,
    zIndex: 5,
  },
  text: { fontWeight: '900' },
});
