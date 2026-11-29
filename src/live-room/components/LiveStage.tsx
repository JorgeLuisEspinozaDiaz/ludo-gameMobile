import Clipboard from '@react-native-clipboard/clipboard';
import { VideoView } from '@livekit/react-native';
import {
  Check,
  ChevronDown,
  Copy,
  Settings2,
  Volume2,
  VolumeX,
  Wallet,
} from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSessionStore } from '@/auth';
import { absoluteUrl } from '@/shared/config/app.config';
import { useNow } from '@/shared/hooks/useNow';
import { radius, space, useTheme } from '@/shared/theme/theme';
import { AppText, Icon, toast } from '@/shared/ui';
import { useLiveVideo } from '../hooks/useLiveVideo';
import { useLiveRoomStore } from '../store/liveRoomStore';

/** Por debajo de este alto el espacio libre no sirve y el video vuelve a pantalla completa. */
const MIN_VIDEO_AREA = 140;

/**
 * Fondo del en vivo: pantalla compartida del organizador como video principal y su cámara en
 * recuadro (tocar para intercambiar). El video se ajusta al espacio LIBRE entre los controles de
 * arriba (sonido, pago) y lo que hay abajo (`videoBottom`: tablero + comentario), así se ve
 * entero sin quedar tapado. Sin transmisión: la imagen de "en vivo apagado / por iniciar" de la
 * sala con cuenta regresiva, como la web.
 */
export function LiveStage({
  controlsTop,
  videoBottom = 0,
}: {
  controlsTop: number;
  /** Alto ocupado abajo (desde el borde inferior de la pantalla) que el video no debe pisar. */
  videoBottom?: number;
}) {
  const theme = useTheme();
  const live = useLiveRoomStore(s => s.live);
  const tenant = useSessionStore(s => s.tenant);
  const tenantKey = useSessionStore(s => s.tenantKey);
  const [cameraMain, setCameraMain] = useState(false);
  const [qualityOpen, setQualityOpen] = useState(false);
  const [controlsHeight, setControlsHeight] = useState(0);
  const [stageHeight, setStageHeight] = useState(0);
  const maxQuality = tenant?.liveMaxQuality ?? 'high';
  const {
    screen,
    camera,
    status,
    muted,
    setMuted,
    quality,
    setQuality,
    qualityOptions,
  } = useLiveVideo(live.isLive, cameraMain, maxQuality);
  // Botón: "Auto" o la resolución elegida ("540p"); el menú muestra el detalle.
  const selectedQuality =
    qualityOptions.find(q => q.key === quality) ?? qualityOptions[0];
  const qualityPill =
    selectedQuality.key === 'auto'
      ? 'Auto'
      : selectedQuality.label.split(' · ')[1] ?? selectedQuality.label;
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

  const mediaControls = live.isLive && status !== 'unsupported';
  // Espacio libre para el video principal (si es muy chico, pantalla completa).
  const videoTop = controlsTop + controlsHeight + 8;
  const fits =
    stageHeight > 0 && stageHeight - videoTop - videoBottom >= MIN_VIDEO_AREA;
  const videoArea = fits
    ? { top: videoTop, bottom: videoBottom }
    : { top: 0, bottom: 0 };
  // El recuadro de la cámara va debajo de los controles (sonido/calidad y tarjeta de pago).
  const tileTop =
    controlsTop +
    (mediaControls ? 44 : 0) +
    (tenant?.yapeNumber ? (tenant.yapeName ? 74 : 60) : 0) +
    6;

  return (
    <View
      style={StyleSheet.absoluteFill}
      onLayout={e => setStageHeight(e.nativeEvent.layout.height)}
    >
      {showVideo && main ? (
        <>
          <LinearGradient
            colors={['#0b1024', '#05070f']}
            style={StyleSheet.absoluteFill}
          />
          <View style={[styles.videoArea, videoArea]}>
            <VideoView
              videoTrack={main}
              style={StyleSheet.absoluteFill}
              objectFit={main === screen ? 'contain' : 'cover'}
              zOrder={0}
            />
          </View>
        </>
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
          style={[styles.tile, { top: tileTop }]}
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
        onLayout={e => setControlsHeight(e.nativeEvent.layout.height)}
      >
        {mediaControls ? (
          <View style={styles.mediaBar}>
            <Pressable
              onPress={() => setMuted(!muted)}
              style={[styles.mediaBtn, muted && styles.soundOff]}
              accessibilityRole="button"
              accessibilityLabel={muted ? 'Activar sonido' : 'Silenciar'}
            >
              <Icon
                icon={muted ? VolumeX : Volume2}
                size={16}
                color={muted ? theme.night : '#4ade80'}
              />
              {muted ? (
                <AppText variant="label" color={theme.night}>
                  Activar sonido
                </AppText>
              ) : null}
            </Pressable>
            <View style={styles.divider} />
            <View>
              <Pressable
                onPress={() => setQualityOpen(v => !v)}
                style={styles.mediaBtn}
                accessibilityRole="button"
                accessibilityLabel="Calidad del video"
              >
                <Icon icon={Settings2} size={14} color="#fff" />
                <AppText variant="label" color="#fff">
                  {qualityPill}
                </AppText>
                <Icon
                  icon={ChevronDown}
                  size={12}
                  color="rgba(255,255,255,0.7)"
                />
              </Pressable>
              {qualityOpen ? (
                <Animated.View
                  entering={FadeIn.duration(120)}
                  style={[
                    styles.menu,
                    { borderColor: theme.line, backgroundColor: theme.surface },
                  ]}
                >
                  {qualityOptions.map(q => (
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
          </View>
        ) : null}
        {tenant?.yapeNumber ? (
          <PayCard number={tenant.yapeNumber} name={tenant.yapeName} />
        ) : null}
      </View>
    </View>
  );
}

/** "975292370" → "975 292 370" (más fácil de leer y dictar). */
const groupDigits = (n: string) => {
  const d = n.replace(/\D/g, '');
  return d.length === 9 ? d.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3') : n;
};

/** "GUSTAVO PEREZ" → "Gustavo": solo el primer nombre, para que la cápsula sea corta. */
const firstName = (name?: string | null) => {
  const w = name?.trim().split(/\s+/)[0];
  return w ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : null;
};

/**
 * Pago de la sala (Yape / Plin) en una cápsula de una línea, del mismo estilo que la de sonido:
 * número + primer nombre; tocarla copia el número. Ocupa lo mínimo sobre el video.
 */
function PayCard({ number, name }: { number: string; name?: string | null }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(t);
  }, [copied]);
  const copy = () => {
    Clipboard.setString(number.replace(/\D/g, '') || number);
    setCopied(true);
    toast.success('Número de Yape/Plin copiado');
  };
  const holder = firstName(name);
  return (
    <Pressable
      onPress={copy}
      hitSlop={6}
      style={({ pressed }) => [styles.pay, pressed && { opacity: 0.8 }]}
      accessibilityRole="button"
      accessibilityLabel={`Yape o Plin ${number}${
        name ? ` a nombre de ${name}` : ''
      }. Toca para copiar`}
    >
      <View style={styles.payIcon}>
        <Icon icon={Wallet} size={12} color="#fff" />
      </View>
      <AppText variant="micro" color="#e9c6f2" style={styles.payLabel}>
        YAPE
      </AppText>
      <AppText
        variant="caption"
        color="#fff"
        tabular
        numberOfLines={1}
        style={styles.payNumber}
      >
        {groupDigits(number)}
      </AppText>
      {holder ? (
        <AppText
          variant="caption"
          color="rgba(255,255,255,0.65)"
          numberOfLines={1}
          style={styles.payName}
        >
          · {holder}
        </AppText>
      ) : null}
      <View style={[styles.copyBtn, copied && styles.copied]}>
        <Icon icon={copied ? Check : Copy} size={12} color="#fff" />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  videoArea: { position: 'absolute', left: 0, right: 0 },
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
    alignItems: 'flex-start',
    gap: 8,
  },
  // Sonido + calidad en una sola cápsula; va encima de la tarjeta de pago (menú de calidad).
  mediaBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 3,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    zIndex: 2,
  },
  mediaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    height: 30,
    minWidth: 30,
    paddingHorizontal: 9,
    borderRadius: radius.pill,
  },
  soundOff: { backgroundColor: '#fff' },
  divider: {
    width: 1,
    height: 16,
    marginHorizontal: 2,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  pay: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: 260,
    height: 32,
    paddingLeft: 4,
    paddingRight: 4,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderWidth: 1,
    borderColor: 'rgba(170,80,190,0.55)',
  },
  payIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#7b2a8f',
    alignItems: 'center',
    justifyContent: 'center',
  },
  payLabel: { letterSpacing: 0.8 },
  payNumber: { fontWeight: '900', letterSpacing: 0.3 },
  payName: { flexShrink: 1, fontWeight: '600' },
  copyBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  copied: { backgroundColor: '#16a34a' },
  menu: {
    position: 'absolute',
    top: 36,
    left: 0,
    minWidth: 110,
    borderRadius: radius.md,
    borderWidth: 1,
    overflow: 'hidden',
    elevation: 6,
  },
  menuItem: { paddingHorizontal: space.lg, paddingVertical: 9 },
});
