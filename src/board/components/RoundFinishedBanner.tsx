import { Trophy } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, { SlideInUp, SlideOutUp } from 'react-native-reanimated';
import { metaOf, optionLabel } from '@/shared/lib/ludo';
import { formatSoles } from '@/shared/lib/money';
import { radius, space, useTheme } from '@/shared/theme/theme';
import { AppText, Gem, Icon } from '@/shared/ui';
import { useBoardStore } from '../store/boardStore';

/** Al terminar una ronda: color ganador y, si ganaste, tu premio (cae desde arriba 6 s). */
export function RoundFinishedBanner({ me, top }: { me?: string; top: number }) {
  const theme = useTheme();
  const event = useBoardStore(s => s.lastFinished);
  const [hiddenId, setHiddenId] = useState<string | null>(null);
  const visible = event && event.roundId !== hiddenId ? event : null;

  useEffect(() => {
    if (!event) return;
    const t = setTimeout(() => setHiddenId(event.roundId), 6000);
    return () => clearTimeout(t);
  }, [event]);

  if (!visible) return null;
  const mine = visible.winners.find(w => w.userId === me);
  const meta = metaOf(visible.winnerColor);
  return (
    <Animated.View
      key={visible.roundId}
      entering={SlideInUp.springify().damping(16)}
      exiting={SlideOutUp}
      style={[styles.wrap, { top }]}
      pointerEvents="none"
    >
      <LinearGradient colors={[meta.hex, meta.dark]} style={styles.inner}>
        <Gem color={visible.winnerColor} size={42}>
          <Icon icon={Trophy} size={18} color={meta.ink} />
        </Gem>
        <View style={{ flex: 1 }}>
          <AppText variant="label" color="rgba(255,255,255,0.85)">
            RONDA #{visible.number}
          </AppText>
          <AppText variant="subtitle" color="#fff">
            ¡Ganó {optionLabel(visible.winnerColor)}!
          </AppText>
          {mine ? (
            <AppText variant="bodyStrong" color={theme.goldLight}>
              ¡Ganaste {formatSoles(mine.prizeCents)}! Ya está en tu mochila
            </AppText>
          ) : (
            <AppText variant="caption" color="rgba(255,255,255,0.85)">
              {visible.winners.length
                ? `${visible.winners.length} ganador(es)`
                : `Nadie tenía casillas ${meta.plural}`}
            </AppText>
          )}
        </View>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: space.md, right: space.md, zIndex: 80 },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    borderRadius: radius.lg + 2,
    padding: space.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
});
