import { Bell, ChevronsUp, Heart, KeyRound, Play, Radio } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { LUDO_COLORS } from '@/shared/lib/ludo';
import { mix, radius, space, useTheme } from '@/shared/theme/theme';
import type { LudoColor } from '@/shared/types/api';
import { AppText, Gem } from '@/shared/ui';

/**
 * Ilustraciones animadas de la bienvenida (sin imágenes: gradientes, gemas e íconos, así se
 * ven nítidas en cualquier pantalla y toman los colores de la marca).
 */
export const ART_SIZE = 260;

/** Valor 0→1 en bucle (ida y vuelta si `yoyo`). */
function useLoop(duration: number, yoyo = false, delay = 0): SharedValue<number> {
  const v = useSharedValue(0);
  useEffect(() => {
    v.value = withDelay(
      delay,
      withRepeat(
        withTiming(1, {
          duration,
          easing: yoyo ? Easing.inOut(Easing.quad) : Easing.linear,
        }),
        -1,
        yoyo,
      ),
    );
    return () => cancelAnimation(v);
  }, [v, duration, yoyo, delay]);
  return v;
}

function LivePill({ small }: { small?: boolean }) {
  const theme = useTheme();
  const blink = useLoop(700, true);
  const dot = useAnimatedStyle(() => ({ opacity: 0.35 + blink.value * 0.65 }));
  return (
    <View
      style={[
        styles.livePill,
        { backgroundColor: theme.red },
        small && { paddingHorizontal: 7, paddingVertical: 2 },
      ]}
    >
      <Animated.View style={[styles.liveDot, dot]} />
      <AppText variant={small ? 'micro' : 'label'} color="#fff">
        EN VIVO
      </AppText>
    </View>
  );
}

function FloatingHeart({ delay, left, size }: { delay: number; left: number; size: number }) {
  const theme = useTheme();
  const v = useLoop(2600, false, delay);
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateY: -v.value * 110 },
      { translateX: Math.sin(v.value * Math.PI * 2) * 8 },
      { scale: 0.7 + v.value * 0.5 },
    ],
    opacity: v.value < 0.15 ? v.value / 0.15 : 1 - (v.value - 0.15) / 0.85,
  }));
  return (
    <Animated.View style={[styles.heart, { left }, style]}>
      <Heart size={size} color={theme.red} fill={theme.red} />
    </Animated.View>
  );
}

/** 1 · Escenario en vivo: gemas de colores girando alrededor del "play" y corazones subiendo. */
export function HeroArt() {
  const theme = useTheme();
  const spin = useLoop(26000);
  const pulse = useLoop(1200, true);
  const ring = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spin.value * 360}deg` }],
  }));
  const core = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + pulse.value * 0.05 }],
  }));
  const halo = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + pulse.value * 0.28 }],
    opacity: 0.45 - pulse.value * 0.3,
  }));
  const R = ART_SIZE / 2 - 26;
  return (
    <View style={styles.art}>
      <View
        style={[styles.orbit, { borderColor: mix(theme.goldLight, theme.night, 0.6) }]}
      />
      <Animated.View style={[StyleSheet.absoluteFill, ring]}>
        {LUDO_COLORS.map((c, i) => {
          const a = (i / LUDO_COLORS.length) * Math.PI * 2;
          return (
            <Gem
              key={c}
              color={c}
              size={40}
              style={{
                position: 'absolute',
                left: ART_SIZE / 2 + Math.cos(a) * R - 20,
                top: ART_SIZE / 2 + Math.sin(a) * R - 20,
              }}
            />
          );
        })}
      </Animated.View>
      <Animated.View style={[styles.halo, { backgroundColor: theme.neon }, halo]} />
      <Animated.View style={core}>
        <LinearGradient
          colors={[theme.neonCyan, theme.neon, theme.blue]}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.9, y: 1 }}
          style={styles.core}
        >
          <Play size={44} color="#fff" fill="#fff" />
        </LinearGradient>
      </Animated.View>
      <View style={styles.coreBadge}>
        <LivePill />
      </View>
      <FloatingHeart delay={0} left={ART_SIZE - 64} size={22} />
      <FloatingHeart delay={900} left={ART_SIZE - 44} size={16} />
      <FloatingHeart delay={1700} left={ART_SIZE - 80} size={14} />
    </View>
  );
}

const ROOMS: { name: string; colors: [string, string]; gem: LudoColor; likes: string }[] = [
  { name: 'Sala Rubí', colors: ['#ff5f86', '#7a1235'], gem: 'RED', likes: '2,4 mil' },
  { name: 'Sala Esmeralda', colors: ['#2ee6a6', '#0b5a43'], gem: 'GREEN', likes: '1,8 mil' },
  { name: 'Sala Zafiro', colors: ['#5aa2ff', '#1b2f86'], gem: 'BLUE', likes: '960' },
];

const PHONE_W = 150;
const PHONE_H = 250;
const SCREEN_H = PHONE_H - 16;

/** 2 · Feed tipo TikTok: un celular que pasa de sala en sala deslizando hacia arriba. */
export function SwipeArt() {
  const theme = useTheme();
  const y = useSharedValue(0);
  const finger = useSharedValue(0);
  useEffect(() => {
    const step = (to: number) =>
      withDelay(1100, withTiming(to, { duration: 520, easing: Easing.inOut(Easing.cubic) }));
    y.value = withRepeat(
      withSequence(
        step(-SCREEN_H),
        step(-SCREEN_H * 2),
        step(-SCREEN_H * 3),
        withTiming(0, { duration: 0 }),
      ),
      -1,
    );
    const swipe = withSequence(
      withTiming(0, { duration: 0 }),
      withDelay(1100, withTiming(1, { duration: 520, easing: Easing.out(Easing.quad) })),
    );
    finger.value = withRepeat(swipe, -1);
    return () => {
      cancelAnimation(y);
      cancelAnimation(finger);
    };
  }, [y, finger]);
  const strip = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const touch = useAnimatedStyle(() => ({
    transform: [{ translateY: 50 - finger.value * 110 }],
    opacity: finger.value === 0 ? 0 : 1 - finger.value * 0.8,
  }));
  // La primera sala se repite al final: el bucle no "salta".
  const cards = [...ROOMS, ROOMS[0]!];
  return (
    <View style={styles.art}>
      <View
        style={[
          styles.phone,
          { borderColor: mix(theme.line, '#ffffff', 0.25), backgroundColor: theme.deep },
        ]}
      >
        <View style={styles.phoneScreen}>
          <Animated.View style={strip}>
            {cards.map((r, i) => (
              <LinearGradient
                key={`${r.name}-${i}`}
                colors={r.colors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.roomCard}
              >
                <LivePill small />
                <View style={styles.roomCenter}>
                  <Gem color={r.gem} size={54}>
                    <Play size={22} color="#fff" fill="#fff" />
                  </Gem>
                </View>
                <View style={styles.roomFooter}>
                  <AppText variant="caption" color="#fff" style={styles.bold} numberOfLines={1}>
                    {r.name}
                  </AppText>
                  <View style={styles.likes}>
                    <Heart size={11} color="#fff" fill="#fff" />
                    <AppText variant="micro" color="#fff">
                      {r.likes}
                    </AppText>
                  </View>
                </View>
              </LinearGradient>
            ))}
          </Animated.View>
        </View>
      </View>
      <Animated.View
        style={[styles.finger, { borderColor: theme.goldLight }, touch]}
      >
        <View style={[styles.fingerDot, { backgroundColor: theme.goldLight }]} />
      </Animated.View>
      <View style={[styles.swipeHint, { backgroundColor: theme.surface, borderColor: theme.line }]}>
        <ChevronsUp size={16} color={theme.goldLight} />
        <AppText variant="micro" tone="gold">
          DESLIZA
        </AppText>
      </View>
    </View>
  );
}

/** 3 · Jugar: el PIN de 6 dígitos se completa y se eligen colores. */
export function PlayArt() {
  const theme = useTheme();
  const [filled, setFilled] = useState(0);
  useEffect(() => {
    // 0…6 dígitos, una pausa con el PIN completo y vuelve a empezar.
    const t = setInterval(() => setFilled(n => (n >= 9 ? 0 : n + 1)), 380);
    return () => clearInterval(t);
  }, []);
  const digits = Math.min(filled, 6);
  const ready = digits === 6;
  const bob = useLoop(1400, true);
  const gems = useAnimatedStyle(() => ({ transform: [{ translateY: -bob.value * 6 }] }));
  return (
    <View style={styles.art}>
      <View style={[styles.pinCard, { backgroundColor: theme.surface, borderColor: theme.line }]}>
        <View style={styles.pinHeader}>
          <KeyRound size={16} color={theme.goldLight} />
          <AppText variant="caption" tone="muted">
            Tu PIN de la sala
          </AppText>
        </View>
        <View style={styles.pinRow}>
          {Array.from({ length: 6 }, (_, i) => (
            <View
              key={i}
              style={[
                styles.pinBox,
                {
                  backgroundColor: theme.deep,
                  borderColor:
                    i === digits && !ready ? theme.goldLight : ready ? theme.green : theme.line,
                },
              ]}
            >
              {i < digits ? (
                <AppText variant="subtitle" style={styles.pinDot}>
                  •
                </AppText>
              ) : null}
            </View>
          ))}
        </View>
        <LinearGradient
          colors={ready ? [theme.goldLight, theme.gold] : ['rgba(255,255,255,0.08)', 'rgba(255,255,255,0.08)']}
          style={styles.fakeButton}
        >
          <AppText variant="caption" color={ready ? theme.onAccent : theme.muted} style={styles.bold}>
            {ready ? '¡Entrar a jugar!' : 'Entrar a jugar'}
          </AppText>
        </LinearGradient>
      </View>
      <Animated.View style={[styles.gemRow, gems]}>
        {(['RED', 'GREEN', 'YELLOW', 'BLUE'] as LudoColor[]).map((c, i) => (
          <Gem key={c} color={c} size={i === 1 ? 44 : 36} />
        ))}
      </Animated.View>
    </View>
  );
}

function pad(n: number) {
  return String(n).padStart(2, '0');
}

/** 4 · Avisos: campana que suena y las dos notificaciones (programado y en vivo). */
export function AlertsArt() {
  const theme = useTheme();
  const ring = useSharedValue(0);
  const [left, setLeft] = useState(10 * 60);
  useEffect(() => {
    ring.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 90 }),
        withTiming(-1, { duration: 140 }),
        withTiming(0.7, { duration: 120 }),
        withTiming(-0.5, { duration: 110 }),
        withTiming(0, { duration: 100 }),
        withDelay(1400, withTiming(0, { duration: 0 })),
      ),
      -1,
    );
    const t = setInterval(() => setLeft(s => (s <= 1 ? 10 * 60 : s - 1)), 1000);
    return () => {
      cancelAnimation(ring);
      clearInterval(t);
    };
  }, [ring]);
  const bell = useAnimatedStyle(() => ({ transform: [{ rotate: `${ring.value * 16}deg` }] }));
  const float = useLoop(1800, true);
  const cardA = useAnimatedStyle(() => ({ transform: [{ translateY: float.value * 4 }] }));
  const cardB = useAnimatedStyle(() => ({ transform: [{ translateY: -float.value * 4 }] }));
  return (
    <View style={styles.art}>
      <Animated.View style={[styles.bellWrap, bell]}>
        <LinearGradient colors={[theme.goldLight, theme.gold, theme.goldDeep]} style={styles.bell}>
          <Bell size={40} color={theme.onAccent} fill={theme.onAccent} />
        </LinearGradient>
      </Animated.View>
      <Animated.View
        style={[styles.notice, { backgroundColor: theme.surface, borderColor: theme.line }, cardA]}
      >
        <View style={[styles.noticeIcon, { backgroundColor: theme.red }]}>
          <Radio size={14} color="#fff" />
        </View>
        <View style={styles.noticeText}>
          <AppText variant="micro" tone="faint">
            LUDOLIVE · AHORA
          </AppText>
          <AppText variant="caption" style={styles.bold} numberOfLines={1}>
            ¡Tu sala ya está EN VIVO!
          </AppText>
        </View>
      </Animated.View>
      <Animated.View
        style={[
          styles.notice,
          styles.noticeSecond,
          { backgroundColor: theme.surface, borderColor: theme.line },
          cardB,
        ]}
      >
        <View style={[styles.noticeIcon, { backgroundColor: theme.neon }]}>
          <Bell size={14} color="#fff" />
        </View>
        <View style={styles.noticeText}>
          <AppText variant="micro" tone="faint">
            LUDOLIVE · PROGRAMADO
          </AppText>
          <AppText variant="caption" style={styles.bold} numberOfLines={1}>
            Empieza en{' '}
            <AppText variant="caption" tone="gold" tabular style={styles.bold}>
              {pad(Math.floor(left / 60))}:{pad(left % 60)}
            </AppText>
          </AppText>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  art: {
    width: ART_SIZE,
    height: ART_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bold: { fontWeight: '900' },
  orbit: {
    position: 'absolute',
    width: ART_SIZE - 52,
    height: ART_SIZE - 52,
    borderRadius: ART_SIZE,
    borderWidth: 1.5,
    borderStyle: 'dashed',
  },
  halo: { position: 'absolute', width: 120, height: 120, borderRadius: 60 },
  core: {
    width: 108,
    height: 108,
    borderRadius: 54,
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 6,
  },
  coreBadge: { position: 'absolute', top: ART_SIZE / 2 + 44 },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#fff' },
  heart: { position: 'absolute', bottom: 34 },
  phone: {
    width: PHONE_W,
    height: PHONE_H,
    borderRadius: 26,
    borderWidth: 2,
    padding: 6,
  },
  phoneScreen: { flex: 1, borderRadius: 20, overflow: 'hidden' },
  roomCard: { height: SCREEN_H, padding: space.sm, justifyContent: 'space-between' },
  roomCenter: { alignItems: 'center' },
  roomFooter: { gap: 2 },
  likes: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  finger: {
    position: 'absolute',
    right: 12,
    top: ART_SIZE / 2 - 18,
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fingerDot: { width: 14, height: 14, borderRadius: 7 },
  swipeHint: {
    position: 'absolute',
    left: 0,
    bottom: 28,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  pinCard: {
    width: ART_SIZE - 10,
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: space.md,
    gap: space.md,
  },
  pinHeader: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  pinRow: { flexDirection: 'row', gap: 5 },
  pinBox: {
    flex: 1,
    height: 42,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinDot: { fontSize: 22 },
  fakeButton: {
    height: 38,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    marginTop: space.lg,
  },
  bellWrap: { position: 'absolute', top: 6 },
  bell: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notice: {
    position: 'absolute',
    top: 112,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    paddingHorizontal: space.md,
    paddingVertical: space.sm + 2,
  },
  noticeSecond: { top: 180, left: 14, right: -14 },
  noticeIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noticeText: { flex: 1, gap: 1 },
});
