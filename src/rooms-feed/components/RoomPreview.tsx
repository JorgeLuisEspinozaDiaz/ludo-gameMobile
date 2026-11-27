import { Clock, Eye, Heart, RadioTower } from 'lucide-react-native';
import { useMemo } from 'react';
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { formatLikes } from '@/live-room/components/LiveHeader';
import { absoluteUrl } from '@/shared/config/app.config';
import { useNow } from '@/shared/hooks/useNow';
import { themeFromPalette } from '@/shared/theme/palette';
import { radius, space } from '@/shared/theme/theme';
import { AppText, Button, Icon } from '@/shared/ui';
import type { DirectoryRoom } from '../lib/directory';

/** "12:05" o "1:02:30" hasta la hora anunciada. */
export function countdown(to: string, now: number) {
  const total = Math.max(0, Math.floor((new Date(to).getTime() - now) / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

/**
 * Página del feed que todavía no es la activa (o mientras entra): imagen de espera de la sala,
 * logo, nombre y estado (EN VIVO con corazones y espectadores, cuenta regresiva o apagada).
 * Liviana: no abre video ni socket.
 */
export function RoomPreview({
  room,
  entering,
  error,
  onRetry,
}: {
  room: DirectoryRoom;
  /** Es la página visible y la app está entrando a la sala. */
  entering: boolean;
  error?: string | null;
  onRetry?: () => void;
}) {
  const theme = useMemo(() => themeFromPalette(room.palette), [room.palette]);
  const now = useNow(room.scheduledAt && !room.isLive ? 1000 : null);
  const image = absoluteUrl(room.subdomain, room.idleImageUrl);
  const logo = absoluteUrl(room.subdomain, room.logoUrl);

  return (
    <View style={[styles.fill, { backgroundColor: theme.night }]}>
      {image ? (
        <Image
          source={{ uri: image }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
        />
      ) : (
        <LinearGradient
          colors={[theme.blue, theme.night, theme.night]}
          locations={[0, 0.55, 1]}
          style={StyleSheet.absoluteFill}
        />
      )}
      <LinearGradient
        colors={['rgba(0,0,0,0.25)', 'rgba(0,0,0,0.05)', 'rgba(0,0,0,0.8)']}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.center}>
        {logo ? (
          <Image source={{ uri: logo }} style={styles.logo} />
        ) : (
          <View style={[styles.logo, { backgroundColor: theme.blue }]} />
        )}
        <AppText variant="title" color="#fff" align="center" numberOfLines={2}>
          {room.name}
        </AppText>

        {room.isLive ? (
          <View style={styles.row}>
            <View style={[styles.badge, { backgroundColor: '#db2777' }]}>
              <Icon icon={RadioTower} size={12} color="#fff" />
              <AppText variant="label" color="#fff">
                EN VIVO
              </AppText>
            </View>
            <View style={styles.stat}>
              <Heart size={13} color="#f472b6" fill="#ec4899" />
              <AppText variant="bodyStrong" color="#fff" tabular>
                {formatLikes(room.likes)}
              </AppText>
            </View>
            <View style={styles.stat}>
              <Icon icon={Eye} size={13} color="#fff" />
              <AppText variant="bodyStrong" color="#fff" tabular>
                {room.viewerCount}
              </AppText>
            </View>
          </View>
        ) : room.scheduledAt ? (
          <View style={[styles.badge, { backgroundColor: 'rgba(245,183,10,0.9)' }]}>
            <Icon icon={Clock} size={12} color="#1a1300" />
            <AppText variant="label" color="#1a1300" tabular>
              EMPIEZA EN {countdown(room.scheduledAt, now)}
            </AppText>
          </View>
        ) : (
          <AppText variant="caption" color="rgba(255,255,255,0.75)">
            Sin transmisión en este momento
          </AppText>
        )}

        {error ? (
          <View style={styles.error}>
            <AppText variant="caption" color="#fecaca" align="center">
              {error}
            </AppText>
            {onRetry ? (
              <Button title="Reintentar" size="sm" fullWidth={false} onPress={onRetry} />
            ) : null}
          </View>
        ) : entering ? (
          <View style={styles.row}>
            <ActivityIndicator color="#ffd95a" />
            <AppText variant="caption" color="rgba(255,255,255,0.8)">
              Entrando a la sala…
            </AppText>
          </View>
        ) : onRetry ? (
          <Button title="Entrar a la sala" size="sm" fullWidth={false} onPress={onRetry} />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, overflow: 'hidden' },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.xl,
    gap: space.md,
  },
  logo: { width: 96, height: 96, borderRadius: 28 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: radius.pill,
    paddingHorizontal: space.sm + 2,
    paddingVertical: 4,
  },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  error: { alignItems: 'center', gap: space.sm },
});
