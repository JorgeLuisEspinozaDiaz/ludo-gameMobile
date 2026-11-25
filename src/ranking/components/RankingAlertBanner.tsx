import { Star } from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, { BounceIn, FadeOutUp } from 'react-native-reanimated';
import { radius, space, useTheme } from '@/shared/theme/theme';
import { AppText, Icon } from '@/shared/ui';
import { useRankingStore } from '../store/rankingStore';

/** Fanfarria de sala: entra el TOP 1 o hay nuevo rey del ranking. */
export function RankingAlertBanner({ top }: { top: number }) {
  const theme = useTheme();
  const alert = useRankingStore(s => s.rankingAlert);
  const clear = useRankingStore(s => s.clearAlert);
  useEffect(() => {
    if (!alert) return;
    const t = setTimeout(clear, 6000);
    return () => clearTimeout(t);
  }, [alert, clear]);
  if (!alert) return null;
  return (
    <Animated.View
      entering={BounceIn}
      exiting={FadeOutUp}
      style={[styles.wrap, { top }]}
    >
      <Pressable onPress={clear}>
        <LinearGradient
          colors={[theme.goldLight, theme.gold, theme.goldDeep]}
          style={styles.inner}
        >
          <Icon icon={Star} size={28} color={theme.onAccent} />
          <View style={{ flex: 1 }}>
            <AppText variant="subtitle" color={theme.onAccent}>
              {alert.kind === 'crown'
                ? `¡${alert.displayName} es el nuevo TOP 1!`
                : `¡Llegó el TOP 1: ${alert.displayName}!`}
            </AppText>
            <AppText variant="caption" color={theme.onAccent}>
              {alert.rankingPoints} pts de ranking
            </AppText>
          </View>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: space.md, right: space.md, zIndex: 81 },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    borderRadius: radius.lg + 2,
    padding: space.md,
  },
});
