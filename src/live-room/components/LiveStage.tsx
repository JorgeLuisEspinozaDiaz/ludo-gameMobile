import Clipboard from '@react-native-clipboard/clipboard';
import { VideoView } from '@livekit/react-native';
import { Copy, Settings2, Volume2, VolumeX } from 'lucide-react-native';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSessionStore } from '@/auth';
import { absoluteUrl } from '@/shared/config/app.config';
import { useNow } from '@/shared/hooks/useNow';
import { radius, space, useTheme } from '@/shared/theme/theme';
import { AppText, Icon, toast } from '@/shared/ui';
import { QUALITY_OPTIONS, useLiveVideo } from '../hooks/useLiveVideo';
import { useLiveRoomStore } from '../store/liveRoomStore';

/**
 * Fondo del en vivo a pantalla completa: pantalla compartida del organizador como video
 * principal y su cámara en recuadro (tocar para intercambiar). Sin transmisión: la imagen de
 * "en vivo apagado / por iniciar" de la sala con cuenta regresiva, como la web.
 */
export function LiveStage({ controlsTop }: { controlsTop: number }) {
  const theme = useTheme();
  const live = useLiveRoomStore(s => s.live);
  const tenant = useSessionStore(s => s.tenant);
  const tenantKey = useSessionStore(s => s.tenantKey);
  const [cameraMain, setCameraMain] = useState(false);
  const [qualityOpen, setQualityOpen] = useState(false);
  const { screen, camera, status, muted, setMuted, quality, setQuality } =
    useLiveVideo(live.isLive, cameraMain);
  const now = useNow(live.scheduledAt && !live.isLive ? 1000 : null);

  const main = cameraMain ? camera ?? screen : screen ?? camera;
  const tile = main === screen ? camera : screen;
  const showVideo = Boolean(main && status === 'playing');

  const starting = live.isLive || Boolean(live.scheduledAt);
  const image = absoluteUrl(
    tenantKey,
    starting
      ? tenant?.liveStartingMobileImageUrl ??
          tenant?.liveStartingImageUrl ??
          tenant?.liveIdleMobileImageUrl ??
          tenant?.liveIdleImageUrl
      : tenant?.liveIdleMobileImageUrl ?? tenant?.liveIdleImageUrl,
  );

  const countdown = (() => {
    if (!live.scheduledAt || live.isLive) return null;
    const total = Math.floor(
      (new Date(live.scheduledAt).getTime() - now) / 1000,
    );
    if (total <= 0) return null;
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    const pad = (n: number) => String(n).padStart(2, '0');
    return h > 0 ? `${h} h ${pad(m)} min` : `${pad(m)}:${pad(s)}`;
  })();

  const caption = !live.isLive
    ? live.scheduledAt
      ? countdown
        ? `El en vivo empieza en ${countdown}`
        : 'El en vivo está por empezar'
      : 'La transmisión está apagada'
    : status === 'unsupported'
    ? 'Esta instalación no trae el reproductor de video. Reinstala la app.'
    : status === 'reconnecting' || live.reconnecting
    ? 'Reconectando la transmisión…'
    : status === 'playing'
    ? null
    : 'Conectando con la transmisión…';

  const copyYape = () => {
    if (!tenant?.yapeNumber) return;
    Clipboard.setString(tenant.yapeNumber.replace(/\s/g, ''));
    toast.success('Número copiado');
  };

  return (
    <View style={StyleSheet.absoluteFill}>
      {showVideo && main ? (
        <VideoView
          videoTrack={main}
          style={StyleSheet.absoluteFill}
          objectFit={main === screen ? 'contain' : 'cover'}
          zOrder={0}
        />
      ) : image ? (
        <Image
          source={{ uri: image }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
        />
      ) : (
        <LinearGradient
          colors={[theme.blue, theme.night]}
          style={StyleSheet.absoluteFill}
        />
      )}
      <LinearGradient
        colors={['rgba(0,0,0,0.45)', 'transparent', 'rgba(0,0,0,0.8)']}
        locations={[0, 0.4, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      {caption ? (
        <Animated.View
          entering={FadeIn}
          exiting={FadeOut}
          style={styles.captionWrap}
          pointerEvents="none"
        >
          <View style={styles.caption}>
            <AppText variant="bodyStrong" color="#fff" align="center">
              {caption}
            </AppText>
          </View>
        </Animated.View>
      ) : null}

      {showVideo && tile ? (
        <Pressable
          onPress={() => setCameraMain(v => !v)}
          style={[styles.tile, { top: controlsTop + 40 }]}
          accessibilityLabel="Intercambiar video principal"
        >
          <VideoView
            videoTrack={tile}
            style={StyleSheet.absoluteFill}
            objectFit="cover"
            zOrder={1}
          />
        </Pressable>
      ) : null}

      <View
        style={[styles.controls, { top: controlsTop }]}
        pointerEvents="box-none"
      >
        {live.isLive && status !== 'unsupported' ? (
          <>
            <Pressable
              onPress={() => setMuted(!muted)}
              style={styles.chip}
              accessibilityLabel={muted ? 'Activar sonido' : 'Silenciar'}
            >
              <Icon icon={muted ? VolumeX : Volume2} size={14} color="#fff" />
              <AppText variant="label" color="#fff">
                {muted ? 'Sin sonido' : 'Sonido'}
              </AppText>
            </Pressable>
            <Pressable
              onPress={() => setQualityOpen(v => !v)}
              style={styles.chip}
              accessibilityLabel="Calidad del video"
            >
              <Icon icon={Settings2} size={13} color="#fff" />
              <AppText variant="label" color="#fff">
                {QUALITY_OPTIONS.find(q => q.key === quality)?.label}
              </AppText>
            </Pressable>
          </>
        ) : null}
        {tenant?.yapeNumber ? (
          <Pressable
            onPress={copyYape}
            style={[styles.chip, styles.yape]}
            accessibilityLabel={`Yape o Plin ${tenant.yapeNumber}. Toca para copiar`}
          >
            <AppText
              variant="label"
              color="#fff"
              numberOfLines={1}
              style={{ fontFamily: 'monospace' }}
            >
              {tenant.yapeNumber}
              {tenant.yapeName ? ` · ${tenant.yapeName}` : ''}
            </AppText>
            <Icon icon={Copy} size={12} color="rgba(255,255,255,0.8)" />
          </Pressable>
        ) : null}
      </View>
      {qualityOpen ? (
        <Animated.View
          entering={FadeIn.duration(120)}
          style={[
            styles.menu,
            {
              top: controlsTop + 34,
              borderColor: theme.line,
              backgroundColor: theme.surface,
            },
          ]}
        >
          {QUALITY_OPTIONS.map(q => (
            <Pressable
              key={q.key}
              onPress={() => {
                setQuality(q.key);
                setQualityOpen(false);
              }}
              style={styles.menuItem}
            >
              <AppText
                variant="bodyStrong"
                color={q.key === quality ? theme.goldLight : '#fff'}
              >
                {q.label}
              </AppText>
            </Pressable>
          ))}
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  captionWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '30%',
    alignItems: 'center',
    paddingHorizontal: space.xxl,
  },
  caption: {
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  tile: {
    position: 'absolute',
    left: space.sm + 2,
    width: 104,
    height: 138,
    borderRadius: radius.md,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.5)',
    backgroundColor: '#000',
  },
  controls: {
    position: 'absolute',
    left: space.sm + 2,
    right: 64,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 5,
    backgroundColor: 'rgba(0,0,0,0.45)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  yape: { backgroundColor: 'rgba(116,34,132,0.92)', maxWidth: 200 },
  menu: {
    position: 'absolute',
    left: 90,
    borderRadius: radius.md,
    borderWidth: 1,
    overflow: 'hidden',
    zIndex: 50,
  },
  menuItem: { paddingHorizontal: space.lg, paddingVertical: 9 },
});
