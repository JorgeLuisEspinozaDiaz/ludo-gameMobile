import { Coins, Trophy } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, { FadeOut, Keyframe } from 'react-native-reanimated';
import { metaOf, optionLabel } from '@/shared/lib/ludo';
import { formatSoles } from '@/shared/lib/money';
import { mix, radius, space, useTheme } from '@/shared/theme/theme';
import {
  AppText,
  Confetti,
  Gem,
  PulseHalo,
  Shimmer,
  TimerBar,
} from '@/shared/ui';
import { useBoardStore } from '../store/boardStore';

const SHOW_MS = 7000;
const MEDALS = ['🥇', '🥈', '🥉'];

const ENTER = new Keyframe({
  0: { opacity: 0, transform: [{ translateY: -18 }, { scale: 0.96 }] },
  100: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
}).duration(320);

/**
 * Al terminar una ronda: tarjeta con el color ganador, los ganadores con su premio y, si
 * ganaste, tu premio en dorado con papelitos. Se cierra sola (barra de tiempo) o tocándola.
 */
export function RoundFinishedBanner({ me, top }: { me?: string; top: number }) {
  const theme = useTheme();
  const event = useBoardStore(s => s.lastFinished);
  const [hiddenId, setHiddenId] = useState<string | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const visible = event && event.roundId !== hiddenId ? event : null;

  useEffect(() => {
    if (!event) return;
    const t = setTimeout(() => setHiddenId(event.roundId), SHOW_MS);
    return () => clearTimeout(t);
  }, [event]);

  if (!visible) return null;
  const mine = visible.winners.find(w => w.userId === me);
  const meta = metaOf(visible.winnerColor);
  const ranked = [...visible.winners].sort((a, b) => b.prizeCents - a.prizeCents);
  const shown = ranked.slice(0, 3);
  const more = ranked.length - shown.length;
  const totalPrize = visible.winners.reduce((s, w) => s + w.prizeCents, 0);

  return (
    <Animated.View
      key={visible.roundId}
      entering={ENTER}
      exiting={FadeOut.duration(220)}
      style={[styles.wrap, { top }]}
      onLayout={e =>
        setSize({
          width: e.nativeEvent.layout.width,
          height: e.nativeEvent.layout.height,
        })
      }
    >
      <Pressable
        onPress={() => setHiddenId(visible.roundId)}
        accessibilityRole="alert"
        accessibilityLabel={`Ronda ${visible.number}: ganó ${optionLabel(
          visible.winnerColor,
        )}${mine ? `. Ganaste ${formatSoles(mine.prizeCents)}` : ''}`}
      >
        <LinearGradient
          colors={[meta.light, meta.hex, meta.dark]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.frame}
        >
          <LinearGradient
            colors={[mix(meta.dark, '#000000', 0.25), '#0c1124', '#090d1c']}
            start={{ x: 0, y: 0 }}
            end={{ x: 0.6, y: 1 }}
            style={styles.inner}
          >
            <Shimmer />
            <View style={styles.row}>
              <View style={styles.gemWrap}>
                <PulseHalo size={66} color={meta.hex} />
                <Gem color={visible.winnerColor} size={58}>
                  <Trophy size={24} color={meta.ink} strokeWidth={2.4} />
                </Gem>
              </View>
              <View style={styles.texts}>
                <AppText variant="label" color="rgba(255,255,255,0.7)" style={styles.kicker}>
                  RONDA #{visible.number} · RESULTADO
                </AppText>
                <AppText variant="title" color="#fff" numberOfLines={1} style={styles.title}>
                  ¡Ganó{' '}
                  <AppText variant="title" color={meta.light} style={styles.title}>
                    {optionLabel(visible.winnerColor)}
                  </AppText>
                  !
                </AppText>
                <AppText variant="caption" color="rgba(255,255,255,0.7)">
                  {visible.winners.length
                    ? `${visible.winners.length} ganador${
                        visible.winners.length === 1 ? '' : 'es'
                      } · ${formatSoles(totalPrize)} en premios`
                    : `Nadie tenía casillas ${meta.plural}`}
                </AppText>
              </View>
            </View>

            {mine ? (
              <LinearGradient
                colors={[theme.goldLight, theme.gold]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.prize}
              >
                <Coins size={22} color={theme.onAccent} strokeWidth={2.4} />
                <View style={styles.flex}>
                  <AppText variant="subtitle" color={theme.onAccent} style={styles.prizeTitle}>
                    ¡GANASTE {formatSoles(mine.prizeCents)}!
                  </AppText>
                  <AppText variant="caption" color={theme.onAccent}>
                    Ya está en tu Mochila
                  </AppText>
                </View>
              </LinearGradient>
            ) : shown.length ? (
              <View style={styles.winners}>
                {shown.map((w, i) => (
                  <View
                    key={w.userId}
                    style={[styles.winner, { borderColor: mix(meta.hex, '#0c1124', 0.4) }]}
                  >
                    <AppText variant="caption">{MEDALS[i]}</AppText>
                    <AppText variant="caption" color="#fff" numberOfLines={1} style={styles.winnerName}>
                      {w.displayName}
                    </AppText>
                    <AppText variant="caption" tone="gold" tabular style={styles.bold}>
                      {formatSoles(w.prizeCents)}
                    </AppText>
                  </View>
                ))}
                {more > 0 ? (
                  <AppText variant="caption" tone="muted" align="center">
                    y {more} más
                  </AppText>
                ) : null}
              </View>
            ) : null}

            <TimerBar ms={SHOW_MS} color={mine ? theme.goldLight : meta.light} />
          </LinearGradient>
        </LinearGradient>
      </Pressable>
      {mine && size.width ? (
        <Confetti width={size.width} height={size.height + 120} />
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: space.md, right: space.md, zIndex: 80 },
  frame: { borderRadius: radius.xl, padding: 1.5 },
  inner: {
    borderRadius: radius.xl - 1.5,
    paddingHorizontal: space.md,
    paddingTop: space.md,
    paddingBottom: space.sm,
    gap: space.sm + 2,
    overflow: 'hidden',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  gemWrap: { width: 66, height: 66, alignItems: 'center', justifyContent: 'center' },
  texts: { flex: 1, gap: 1 },
  kicker: { letterSpacing: 1.2 },
  title: { fontSize: 24, lineHeight: 29 },
  prize: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm + 2,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  prizeTitle: { fontWeight: '900', letterSpacing: 0.4 },
  flex: { flex: 1 },
  winners: { gap: 5 },
  winner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    borderWidth: 1,
    borderRadius: radius.sm + 2,
    paddingHorizontal: space.sm + 2,
    paddingVertical: 6,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  winnerName: { flex: 1, fontWeight: '700' },
  bold: { fontWeight: '900' },
});
