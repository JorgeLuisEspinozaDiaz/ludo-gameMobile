import { Eye, Heart, WifiOff } from 'lucide-react-native';
import { useEffect, useRef } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSessionStore } from '@/auth';
import { absoluteUrl } from '@/shared/config/app.config';
import { useNow } from '@/shared/hooks/useNow';
import { useRealtimeStore } from '@/shared/realtime/socketClient';
import { radius, space, useTheme } from '@/shared/theme/theme';
import { MenuButton } from '@/player-profile/components/MenuButton';
import { AnimatedCounter, AppText, Icon } from '@/shared/ui';
import { useLiveRoomStore } from '../store/liveRoomStore';

/** 1234 → "1.2K", como en TikTok. */
export function formatLikes(n: number) {
  if (n < 1000) return String(n);
  if (n < 1_000_000)
    return `${(n / 1000).toFixed(n < 10_000 ? 1 : 0).replace(/\.0$/, '')}K`;
  return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
}

/**
 * Cabecera del en vivo: botón del jugador (abre el menú con su información), sala + me gusta,
 * espectadores (👁), LIVE con tiempo transcurrido u OFF. Los me gusta van como en TikTok: mis
 * toques llenan una barra de carga sobre el número (`charge`) y el total sube contando, con un
 * latido del corazón, cuando el lote llega al servidor.
 */
export function LiveHeader({
  likes,
  charge = 0,
  charging = false,
  onOpenAudience,
}: {
  likes: number;
  /** Llenado de la barra de carga de mis corazones aún sin enviar (0–1). */
  charge?: number;
  /** Se está tocando el corazón (muestra la barra). */
  charging?: boolean;
  onOpenAudience: () => void;
}) {
  const theme = useTheme();
  const tenant = useSessionStore(s => s.tenant);
  const tenantKey = useSessionStore(s => s.tenantKey);
  const live = useLiveRoomStore(s => s.live);
  const connected = useRealtimeStore(s => s.connected);
  const logo = absoluteUrl(tenantKey, tenant?.brandLogoUrl);

  return (
    <Animated.View entering={FadeInDown.duration(400)} style={styles.row}>
      <MenuButton />
      <View style={styles.brand}>
        {logo ? <Image source={{ uri: logo }} style={styles.logo} /> : null}
        <View style={{ maxWidth: 120 }}>
          <AppText variant="bodyStrong" color="#fff" numberOfLines={1}>
            {tenant?.name ?? 'Sala'}
          </AppText>
          <LikeChargeBar charge={charge} visible={charging} />
          <LikesCount likes={likes} />
        </View>
      </View>
      <Pressable
        onPress={onOpenAudience}
        style={styles.viewers}
        accessibilityLabel={`${live.viewerCount} personas en la sala`}
      >
        <Icon icon={Eye} size={13} color="#fff" />
        <AppText variant="label" color="#fff" tabular>
          {live.viewerCount}
        </AppText>
      </Pressable>
      {live.isLive ? <LiveBadge since={live.startedAt} /> : <OffBadge />}
      {!connected ? (
        <Icon icon={WifiOff} size={16} color={theme.orange} />
      ) : null}
    </Animated.View>
  );
}

/** Barra de carga rosada (sobre el número) que se llena con mis toques del corazón. */
function LikeChargeBar({
  charge,
  visible,
}: {
  charge: number;
  visible: boolean;
}) {
  const fill = useSharedValue(0);
  const shown = useSharedValue(0);
  useEffect(() => {
    fill.value = withTiming(Math.min(1, Math.max(0, charge)), {
      duration: 140,
    });
  }, [charge, fill]);
  useEffect(() => {
    // Al soltar, la barra se queda un momento (se ve que "se envió") y luego se esconde.
    shown.value = visible
      ? withTiming(1, { duration: 120 })
      : withDelay(500, withTiming(0, { duration: 300 }));
  }, [visible, shown]);
  const trackStyle = useAnimatedStyle(() => ({ opacity: shown.value }));
  const fillStyle = useAnimatedStyle(() => ({ width: `${fill.value * 100}%` }));
  return (
    <Animated.View
      style={[styles.chargeTrack, trackStyle]}
      pointerEvents="none"
    >
      <Animated.View style={[styles.chargeFill, fillStyle]}>
        <LinearGradient
          colors={['#ff8fc7', '#fe2c55']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </Animated.View>
  );
}

/** Total de me gusta: sube contando y el corazón late cuando aumenta. */
function LikesCount({ likes }: { likes: number }) {
  const beat = useSharedValue(1);
  const prev = useRef(likes);
  useEffect(() => {
    if (likes > prev.current)
      beat.value = withSequence(
        withTiming(1.45, { duration: 110 }),
        withSpring(1, { damping: 6, stiffness: 220 }),
      );
    prev.current = likes;
  }, [likes, beat]);
  const heartStyle = useAnimatedStyle(() => ({
    transform: [{ scale: beat.value }],
  }));
  return (
    <View
      style={styles.likes}
      accessibilityLabel={`${formatLikes(likes)} me gusta`}
    >
      <Animated.View style={heartStyle}>
        <Heart size={10} color="#f472b6" fill="#ec4899" />
      </Animated.View>
      <AnimatedCounter
        value={likes}
        format="compact"
        duration={600}
        style={styles.likesText}
      />
    </View>
  );
}

function LiveBadge({ since }: { since: string | null }) {
  const now = useNow(1000);
  let elapsed = '';
  if (since) {
    const total = Math.max(
      0,
      Math.floor((now - new Date(since).getTime()) / 1000),
    );
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    const pad = (n: number) => String(n).padStart(2, '0');
    elapsed = h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
  }
  return (
    <View style={[styles.badge, { backgroundColor: '#db2777' }]}>
      <AppText variant="label" color="#fff">
        LIVE {elapsed}
      </AppText>
    </View>
  );
}

function OffBadge() {
  return (
    <View style={[styles.badge, { backgroundColor: 'rgba(255,255,255,0.15)' }]}>
      <AppText variant="label" color="#e2e8f0">
        OFF
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: space.sm + 2,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderRadius: radius.pill,
    paddingVertical: 3,
    paddingLeft: 3,
    paddingRight: space.md,
    flexShrink: 1,
  },
  logo: { width: 30, height: 30, borderRadius: 15 },
  likes: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  likesText: {
    fontSize: 10,
    fontWeight: '800',
    color: 'rgba(255,255,255,0.9)',
    minWidth: 40,
    includeFontPadding: false,
  },
  chargeTrack: {
    width: 72,
    height: 3,
    marginTop: 2,
    marginBottom: 1,
    borderRadius: 2,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  chargeFill: { height: 3, borderRadius: 2, overflow: 'hidden' },
  viewers: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.45)',
    borderRadius: radius.pill,
    paddingHorizontal: space.sm,
    paddingVertical: 5,
  },
  badge: { borderRadius: radius.sm, paddingHorizontal: 7, paddingVertical: 4 },
});
