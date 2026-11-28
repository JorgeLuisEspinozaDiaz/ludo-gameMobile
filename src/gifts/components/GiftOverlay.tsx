import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  FadeOutLeft,
  LinearTransition,
  SlideInLeft,
  ZoomIn,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { useSessionStore } from '@/auth';
import { absoluteUrl } from '@/shared/config/app.config';
import { radius, space } from '@/shared/theme/theme';
import { AppText, Avatar, Confetti, PulseHalo } from '@/shared/ui';
import { artOf } from '../catalog';
import { useGiftsStore, type GiftBanner } from '../store/giftsStore';
import type { GiftEvent } from '../types';
import { AlphaVideo, alphaVideoSupported } from './AlphaVideo';
import { GiftIcon } from './GiftIcon';

/** Un aviso chico se va solo este tiempo después del último regalo de su combo. */
const BANNER_MS = 3600;

/**
 * Regalos que llegan a la sala (de todos): los chicos como avisos que entran por la izquierda
 * sobre el chat, con su combo (x2, x3…). Las animaciones van de a una: el VIDEO del regalo
 * (MP4 con transparencia, como AlphaPlayer) si la app lo trae; si no, o si falla, la animación
 * dibujada (los grandes a pantalla completa con confeti). No captura toques.
 */
export function GiftOverlay({ bannersTop }: { bannersTop: number }) {
  const banners = useGiftsStore(s => s.banners);
  const fx = useGiftsStore(s => s.fxQueue[0] ?? null);
  const loadVideos = useGiftsStore(s => s.loadVideos);
  useEffect(() => {
    void loadVideos();
  }, [loadVideos]);
  return (
    <View style={styles.fill} pointerEvents="none">
      <View style={[styles.banners, { top: bannersTop }]}>
        {banners.map(b => (
          <BannerRow key={b.key} banner={b} />
        ))}
      </View>
      {fx ? <GiftFx key={fx.id} event={fx} /> : null}
    </View>
  );
}

function BannerRow({ banner }: { banner: GiftBanner }) {
  const dismiss = useGiftsStore(s => s.dismissBanner);
  const tenantKey = useSessionStore(s => s.tenantKey);
  const ev = banner.event;
  const glow = artOf(ev.giftId).glow;

  useEffect(() => {
    const t = setTimeout(() => dismiss(banner.key), BANNER_MS);
    return () => clearTimeout(t);
  }, [banner.key, banner.updatedAt, dismiss]);

  return (
    <Animated.View
      entering={SlideInLeft.springify().damping(16)}
      exiting={FadeOutLeft.duration(220)}
      layout={LinearTransition.springify().damping(18)}
      style={styles.bannerRow}
    >
      <LinearGradient
        colors={[`${glow}E6`, 'rgba(15,23,42,0.55)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.banner}
      >
        <Avatar
          name={ev.displayName}
          uri={absoluteUrl(tenantKey, ev.avatarUrl)}
          size={30}
          ring="#ffffff"
        />
        <View style={styles.bannerTexts}>
          <AppText
            variant="bodyStrong"
            color="#fff"
            numberOfLines={1}
            style={styles.bannerName}
          >
            {ev.displayName}
          </AppText>
          <AppText
            variant="micro"
            color="rgba(255,255,255,0.9)"
            numberOfLines={1}
          >
            envió {ev.giftName}
          </AppText>
        </View>
        <View style={styles.bannerGift}>
          <GiftIcon giftId={ev.giftId} size={46} />
        </View>
      </LinearGradient>
      <Animated.View
        key={banner.combo}
        entering={ZoomIn.springify().damping(8).stiffness(240)}
      >
        <AppText style={[styles.combo, { textShadowColor: glow }]}>
          x{banner.combo}
        </AppText>
      </Animated.View>
    </Animated.View>
  );
}

/** Una animación de la cola: video si hay, o la dibujada (solo grandes). */
function GiftFx({ event }: { event: GiftEvent }) {
  const shiftFx = useGiftsStore(s => s.shiftFx);
  const hasVideo = useGiftsStore(s => s.videos.has(event.giftId));
  const tier =
    useGiftsStore(
      s => s.catalog?.gifts.find(g => g.id === event.giftId)?.tier,
    ) ?? artOf(event.giftId).tier;
  const big = tier === 'big' || tier === 'epic';
  const [failed, setFailed] = useState(false);
  const useVideo = hasVideo && alphaVideoSupported && !failed;

  // Seguro: si el video nunca avisa que terminó, la cola sigue igual.
  useEffect(() => {
    const t = setTimeout(shiftFx, 8000);
    return () => clearTimeout(t);
  }, [shiftFx]);
  // Regalo chico sin video (o falló): el aviso del chat basta.
  useEffect(() => {
    if (!useVideo && !big) shiftFx();
  }, [useVideo, big, shiftFx]);

  if (useVideo)
    return (
      <VideoFx
        event={event}
        big={big}
        medium={tier === 'medium'}
        onEnd={ok => (ok ? shiftFx() : setFailed(true))}
      />
    );
  return big ? <BigGift event={event} /> : null;
}

function VideoFx({
  event,
  big,
  medium,
  onEnd,
}: {
  event: GiftEvent;
  big: boolean;
  medium: boolean;
  onEnd: (ok: boolean) => void;
}) {
  const { width, height } = useWindowDimensions();
  const look = artOf(event.giftId);
  const side = big
    ? Math.min(width, height * 0.62)
    : Math.min(width, height) * (medium ? 0.62 : 0.46);
  return (
    <Animated.View
      entering={FadeIn.duration(150)}
      exiting={FadeOut.duration(250)}
      style={styles.big}
    >
      {big ? <View style={styles.bigDim} /> : null}
      <View style={[styles.bigCenter, !big && { marginTop: -height * 0.12 }]}>
        <AlphaVideo
          giftId={event.giftId}
          onEnd={onEnd}
          style={{ width: side, height: side }}
        />
        {big ? (
          <Animated.View entering={FadeIn.delay(250)} style={styles.bigCaption}>
            <AppText
              variant="subtitle"
              color="#fff"
              align="center"
              numberOfLines={1}
            >
              {event.displayName}
            </AppText>
            <AppText variant="bodyStrong" color={look.glow} align="center">
              envió {event.giftName}
              {event.count > 1 ? ` x${event.count}` : ''}
            </AppText>
          </Animated.View>
        ) : null}
      </View>
    </Animated.View>
  );
}

/** Animación dibujada a pantalla completa (sin video). */
function BigGift({ event }: { event: GiftEvent }) {
  const shiftBig = useGiftsStore(s => s.shiftFx);
  const { width, height } = useWindowDimensions();
  const look = artOf(event.giftId);
  const epic = look.tier === 'epic';
  const rain = event.giftId === 'lluvia-dados';

  useEffect(() => {
    const t = setTimeout(shiftBig, epic ? 4200 : 3300);
    return () => clearTimeout(t);
  }, [shiftBig, epic]);

  return (
    <Animated.View
      entering={FadeIn.duration(200)}
      exiting={FadeOut.duration(300)}
      style={styles.big}
    >
      <View style={styles.bigDim} />
      {rain ? <DiceRain width={width} height={height} /> : null}
      <Confetti width={width} height={height} count={epic ? 36 : 22} />
      <View style={styles.bigCenter}>
        <View style={styles.bigArt}>
          <PulseHalo
            size={epic ? 260 : 220}
            color={look.glow}
            style={styles.halo}
          />
          <Animated.View
            entering={ZoomIn.springify().damping(9).stiffness(120)}
          >
            <GiftIcon giftId={event.giftId} size={epic ? 200 : 170} />
          </Animated.View>
        </View>
        <Animated.View entering={FadeIn.delay(250)} style={styles.bigCaption}>
          <AppText
            variant="subtitle"
            color="#fff"
            align="center"
            numberOfLines={1}
          >
            {event.displayName}
          </AppText>
          <AppText variant="bodyStrong" color={look.glow} align="center">
            envió {event.giftName}
            {event.count > 1 ? ` x${event.count}` : ''}
          </AppText>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

/** Dados cayendo por toda la pantalla (regalo "Lluvia de dados"). */
function DiceRain({ width, height }: { width: number; height: number }) {
  const drops = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => ({
        x: Math.random() * (width - 40),
        delay: i * 110 + Math.random() * 120,
        duration: 1700 + Math.random() * 900,
        spin: (Math.random() > 0.5 ? 1 : -1) * (180 + Math.random() * 360),
        size: 26 + Math.random() * 16,
      })),
    [width],
  );
  return (
    <>
      {drops.map((d, i) => (
        <FallingDie key={i} {...d} height={height} />
      ))}
    </>
  );
}

function FallingDie({
  x,
  delay,
  duration,
  spin,
  size,
  height,
}: {
  x: number;
  delay: number;
  duration: number;
  spin: number;
  size: number;
  height: number;
}) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(
      delay,
      withTiming(1, { duration, easing: Easing.in(Easing.quad) }),
    );
  }, [p, delay, duration]);
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateY: -60 + p.value * (height + 120) },
      { rotate: `${p.value * spin}deg` },
    ],
  }));
  return (
    <Animated.View style={[styles.drop, { left: x }, style]}>
      <GiftIcon giftId="dado" size={size} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { ...StyleSheet.absoluteFill, zIndex: 60, elevation: 60 },
  banners: { position: 'absolute', left: space.sm, right: 80, gap: space.sm },
  bannerRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: 4,
    paddingLeft: 4,
    paddingRight: 52,
    borderRadius: radius.pill,
    maxWidth: 240,
  },
  bannerTexts: { flexShrink: 1 },
  bannerName: { fontSize: 12, maxWidth: 120 },
  bannerGift: { position: 'absolute', right: 2, top: -8 },
  combo: {
    fontSize: 26,
    fontWeight: '900',
    fontStyle: 'italic',
    color: '#fff',
    textShadowRadius: 8,
  },
  big: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bigDim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.35)' },
  bigCenter: { alignItems: 'center', gap: space.md },
  bigArt: { alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute' },
  bigCaption: {
    alignItems: 'center',
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderRadius: radius.lg,
    backgroundColor: 'rgba(0,0,0,0.45)',
    maxWidth: 300,
  },
  drop: { position: 'absolute', top: 0 },
});
