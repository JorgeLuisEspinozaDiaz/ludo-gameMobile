import { Crown, Sparkles } from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, { FadeOut, Keyframe } from 'react-native-reanimated';
import { haptic } from '@/shared/lib/haptics';
import { radius, space, useTheme } from '@/shared/theme/theme';
import { AppText, PulseHalo, Shimmer, TimerBar } from '@/shared/ui';
import { useRankingStore } from '../store/rankingStore';

const SHOW_MS = 6500;

/** Baja y aparece con firmeza, sin rebote (no tapa el juego más de lo necesario). */
const ENTER = new Keyframe({
  0: { opacity: 0, transform: [{ translateY: -18 }, { scale: 0.96 }] },
  100: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
}).duration(320);

/**
 * Fanfarria de sala: entra el TOP 1 o hay nuevo rey del ranking. Tarjeta "de oro" con corona,
 * halo, destello y barra de tiempo; se cierra sola o tocándola.
 */
export function RankingAlertBanner({ top }: { top: number }) {
  const theme = useTheme();
  const alert = useRankingStore(s => s.rankingAlert);
  const clear = useRankingStore(s => s.clearAlert);
  useEffect(() => {
    if (!alert) return;
    haptic([0, 40, 60, 40]);
    const t = setTimeout(clear, SHOW_MS);
    return () => clearTimeout(t);
  }, [alert, clear]);
  if (!alert) return null;
  const crown = alert.kind === 'crown';
  return (
    <Animated.View
      key={`${alert.userId}-${alert.kind}`}
      entering={ENTER}
      exiting={FadeOut.duration(220)}
      style={[styles.wrap, { top }]}
    >
      <Pressable
        onPress={clear}
        accessibilityRole="alert"
        accessibilityLabel={
          crown
            ? `${alert.displayName} es el nuevo TOP 1`
            : `Llegó el TOP 1: ${alert.displayName}`
        }
      >
        <LinearGradient
          colors={[theme.goldLight, theme.gold, theme.goldDeep, theme.goldLight]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.frame}
        >
          <LinearGradient
            colors={['#2b2108', '#17120a', '#0d0b08']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.inner}
          >
            <Shimmer />
            <View style={styles.row}>
              <View style={styles.crownWrap}>
                <PulseHalo size={64} color={theme.gold} />
                <LinearGradient
                  colors={[theme.goldLight, theme.gold, theme.goldDeep]}
                  style={styles.crown}
                >
                  <Crown
                    size={30}
                    color={theme.onAccent}
                    fill={theme.onAccent}
                    strokeWidth={1.6}
                  />
                </LinearGradient>
              </View>
              <View style={styles.texts}>
                <View style={styles.kicker}>
                  <Sparkles size={12} color={theme.goldLight} />
                  <AppText variant="label" tone="gold" style={styles.kickerText}>
                    {crown ? 'NUEVO REY DE LA SALA' : 'TOP 1 DEL RANKING'}
                  </AppText>
                </View>
                <AppText
                  variant="title"
                  color="#fff"
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.7}
                  style={styles.name}
                >
                  {alert.displayName}
                </AppText>
                <View style={styles.meta}>
                  <AppText variant="caption" color="rgba(255,255,255,0.75)">
                    {crown ? 'tomó el primer puesto' : 'acaba de entrar a la sala'}
                  </AppText>
                  <View style={[styles.pts, { borderColor: theme.goldDeep }]}>
                    <AppText variant="micro" tone="gold" tabular>
                      {alert.rankingPoints.toLocaleString('es-PE')} PTS
                    </AppText>
                  </View>
                </View>
              </View>
            </View>
            <TimerBar ms={SHOW_MS} color={theme.goldLight} />
          </LinearGradient>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: space.md, right: space.md, zIndex: 81 },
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
  crownWrap: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  crown: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.55)',
  },
  texts: { flex: 1, gap: 1 },
  kicker: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  kickerText: { letterSpacing: 1.4 },
  name: { fontSize: 24, lineHeight: 29 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  pts: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 7,
    paddingVertical: 2,
    backgroundColor: 'rgba(245,183,10,0.12)',
  },
});
