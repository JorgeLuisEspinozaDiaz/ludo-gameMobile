import { Eye, Heart, WifiOff } from 'lucide-react-native';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSessionStore } from '@/auth';
import { absoluteUrl } from '@/shared/config/app.config';
import { useNow } from '@/shared/hooks/useNow';
import { useRealtimeStore } from '@/shared/realtime/socketClient';
import { radius, space, useTheme } from '@/shared/theme/theme';
import { MenuButton } from '@/player-profile/components/MenuButton';
import { AppText, Icon } from '@/shared/ui';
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
 * espectadores (👁), LIVE con tiempo transcurrido u OFF.
 */
export function LiveHeader({
  likes,
  onOpenAudience,
}: {
  likes: number;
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
          <View style={styles.likes}>
            <Heart size={10} color="#f472b6" fill="#ec4899" />
            <AppText variant="micro" color="rgba(255,255,255,0.85)" tabular>
              {formatLikes(likes)}
            </AppText>
          </View>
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
