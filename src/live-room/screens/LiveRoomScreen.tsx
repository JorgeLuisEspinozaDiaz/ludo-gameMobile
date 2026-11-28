import type { DrawerNavigationProp } from '@react-navigation/drawer';
import { useNavigation } from '@react-navigation/native';
import {
  Backpack,
  Clock,
  Dices,
  Flame,
  Forward,
  Gift,
  Heart,
  History,
  type LucideIcon,
} from 'lucide-react-native';
import { useCallback, useRef, useState } from 'react';
import { Pressable, Share, StyleSheet, View } from 'react-native';
import Animated, {
  FadeInRight,
  useAnimatedStyle,
  ZoomIn,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { DrawerParamList } from '@/app/navigation/types';
import { useAccess, useSessionStore } from '@/auth';
import { PlaySheet } from '@/auth/components/PlaySheet';
import {
  BingoDraw,
  ColorBoard,
  GAMES,
  gameOf,
  RoundFinishedBanner,
  useBoardStore,
} from '@/board';
import {
  ChallengesSheet,
  ChallengeWinDialog,
  useRoomChallenges,
} from '@/challenges';
import { GiftOverlay, GiftSheet } from '@/gifts';
import { RankingAlertBanner, useLiveRounds } from '@/ranking';
import { watchUrlFor } from '@/shared/config/app.config';
import { useKeyboardLift } from '@/shared/hooks/useKeyboardLift';
import { metaOf } from '@/shared/lib/ludo';
import { radius, space, useTheme } from '@/shared/theme/theme';
import { AppText, Dot, Icon, IconButton, useToastOffset } from '@/shared/ui';
import { AudienceSheet } from '../components/AudienceSheet';
import { ChatOverlay } from '../components/ChatOverlay';
import { CommentBar } from '../components/CommentBar';
import { HeartsLayer, useHearts } from '../components/HeartsLayer';
import { LiveHeader } from '../components/LiveHeader';
import { LiveStage } from '../components/LiveStage';
import { useLikeCharge } from '../hooks/useLikeCharge';
import { useLiveRoomStore } from '../store/liveRoomStore';

/**
 * Sala en vivo estilo TikTok (port de MobileLiveStage de la web), como página activa del feed:
 * video a pantalla completa, chat encima, opciones a la derecha, tablero de la ronda abajo y
 * barra de comentario. Sin cuenta en la sala (invitado): video, corazones y SOLO el botón Jugar.
 */
export function LiveRoomScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<DrawerNavigationProp<DrawerParamList>>();
  const { hasModule: planHas } = useAccess();
  const me = useSessionStore(s => s.session?.userId);
  const guest = useSessionStore(s => !s.session);
  const pendingRequest = useSessionStore(s => !!s.pendingRequest);
  const [playOpen, setPlayOpen] = useState(false);
  // Invitado: sin /access/me. La sala está en el feed porque tiene en vivo; nada más se muestra.
  const hasModule: typeof planHas = m => (guest ? m === 'live' : planHas(m));
  const tenant = useSessionStore(s => s.tenant);
  const giftsEnabled = !!tenant?.giftsEnabled;
  const tenantKey = useSessionStore(s => s.tenantKey);
  const round = useBoardStore(s => s.round);
  const live = useLiveRoomStore(s => s.live);
  const invitedBy = useLiveRoomStore(s => s.invitedBy);
  const sendLikes = useLiveRoomStore(s => s.sendLikes);
  const [audienceOpen, setAudienceOpen] = useState(false);
  const [challengesOpen, setChallengesOpen] = useState(false);
  const [giftsOpen, setGiftsOpen] = useState(false);
  const game = gameOf(tenant?.game);
  const bingoMachine = tenant?.bingoMachineEnabled !== false;
  const { rounds } = useLiveRounds(hasModule('rounds'));
  const challenge =
    useRoomChallenges(hasModule('challenges')).data?.active[0] ?? null;

  // ── Me gusta (estilo TikTok): el total es de toda la sala y NO sube con cada toque; los toques
  // llenan la barra de carga de la cabecera y la racha xN, y se envían en lote. ──
  const { hearts, spawn, remove } = useHearts();
  const likes = live.likes ?? 0;
  const {
    tap: tapLike,
    combo,
    pending,
    charge,
  } = useLikeCharge({ serverLikes: likes, sendLikes, spawn });

  const share = () => {
    if (!tenantKey) return;
    const url = watchUrlFor(tenantKey);
    void Share.share({
      message: `Mira el en vivo de ${tenant?.name ?? 'LudoLive'} 🎲 ${url}`,
      url,
      title: tenant?.name ?? 'LudoLive',
    }).catch(() => undefined);
  };

  // ── Teclado: mientras el jugador escribe, la barra de comentario sube con el teclado y el
  // tablero se oculta (así se ven el chat y el video, como en TikTok). ──
  const [typing, setTyping] = useState(false);
  const onTypingChange = useCallback((v: boolean) => setTyping(v), []);
  const { lift } = useKeyboardLift(typing);
  const restPad = insets.bottom + space.sm;
  const layerStyle = useAnimatedStyle(() => ({
    paddingBottom: Math.max(restPad, lift.value + space.xs),
  }));

  const showBoard = !guest && hasModule('rounds') && !typing;
  // Lo que ocupa la parte de abajo (tablero + comentario): el video se acomoda encima. Mientras
  // se escribe (tablero oculto, teclado subiendo) se mantiene el tamaño de antes para que no salte.
  const [rootHeight, setRootHeight] = useState(0);
  const [bottomTop, setBottomTop] = useState(0);
  const measuredBottom = rootHeight && bottomTop ? rootHeight - bottomTop : 0;
  const restBottom = useRef(0);
  if (!typing) restBottom.current = measuredBottom;
  const videoBottom = typing ? restBottom.current : measuredBottom;
  const bingoDraw = game === 'bingo' && bingoMachine && !!round?.draw;
  const latestWinner = rounds[0]?.winnerColor ?? null;
  const headerTop = insets.top + 6;
  // Avisos bajo la cabecera del en vivo (el ToastHost es uno solo, en la raíz de la app).
  useToastOffset(44);

  return (
    <View
      style={[styles.root, { backgroundColor: theme.night }]}
      onLayout={e => setRootHeight(e.nativeEvent.layout.height)}
    >
      {hasModule('live') ? (
        <LiveStage controlsTop={headerTop + 48} videoBottom={videoBottom} />
      ) : null}

      <Animated.View
        style={[styles.layer, { paddingTop: headerTop }, layerStyle]}
        pointerEvents="box-none"
      >
        <LiveHeader
          likes={likes}
          charge={charge}
          charging={pending > 0}
          onOpenAudience={() => setAudienceOpen(true)}
        />
        {invitedBy ? (
          <View style={styles.invited}>
            <AppText variant="caption" tone="gold" numberOfLines={1}>
              {invitedBy} te invitó a la transmisión
            </AppText>
          </View>
        ) : null}

        {/* Zona flexible: chat abajo a la izquierda, opciones a la derecha. */}
        <View style={styles.middle} pointerEvents="box-none">
          <ChatOverlay />
          <View style={styles.rail} pointerEvents="box-none">
            {guest ? (
              <RailButton
                icon={pendingRequest ? Clock : Dices}
                label={pendingRequest ? 'Pendiente' : 'Jugar'}
                tone={theme.goldLight}
                onPress={() => setPlayOpen(true)}
                delay={0}
                big
              />
            ) : null}
            {!guest && challenge ? (
              <RailButton
                icon={Flame}
                label="Reto"
                tone={theme.orange}
                sub={
                  challenge.me && !challenge.me.won
                    ? `${challenge.me.points}/${challenge.targetPoints}`
                    : undefined
                }
                onPress={() => setChallengesOpen(true)}
                delay={0}
              />
            ) : null}
            {showBoard ? (
              <RailButton
                icon={History}
                label="Rondas"
                tone={theme.gold}
                sub={rounds.length ? String(rounds.length) : undefined}
                dot={latestWinner ? metaOf(latestWinner).hex : undefined}
                onPress={() =>
                  navigation.navigate('Ranking', {
                    screen: 'RoundsHistory',
                    initial: false,
                  })
                }
                delay={80}
              />
            ) : null}
          </View>
        </View>

        <View
          pointerEvents="box-none"
          onLayout={e => setBottomTop(e.nativeEvent.layout.y)}
        >
          {showBoard && round && !bingoDraw ? (
            <ColorBoard
              round={round}
              me={me}
              unit={game === 'bingo' ? 'número(s)' : 'color(es)'}
            />
          ) : null}
          {showBoard && round && bingoDraw ? (
            <BingoDraw round={round} me={me} />
          ) : null}
          {showBoard && !round ? (
            <View style={styles.waiting}>
              <AppText variant="bodyStrong" color="#fff" align="center">
                {GAMES[game].emoji} El organizador abrirá la próxima ronda en
                breve
              </AppText>
            </View>
          ) : null}

          {guest ? (
            <View style={styles.guestBar}>
              <HeartButton
                active={likes > 0 || combo > 0}
                combo={combo}
                onPress={tapLike}
              />
              <IconButton icon={Forward} label="Compartir" onPress={share} />
            </View>
          ) : (
            <CommentBar
              onTypingChange={onTypingChange}
              actions={
                <>
                  {hasModule('wallet') ? (
                    <IconButton
                      icon={Backpack}
                      label="Abrir mochila"
                      background="rgba(255,61,110,0.3)"
                      ring="rgba(255,61,110,0.6)"
                      onPress={() => navigation.openDrawer()}
                    />
                  ) : null}
                  {/* Regalos: solo si la consola activó el módulo para esta sala. */}
                  {giftsEnabled ? (
                    <IconButton
                      icon={Gift}
                      label="Regalos"
                      color="#fde68a"
                      background="rgba(245,183,10,0.22)"
                      ring="rgba(245,183,10,0.55)"
                      onPress={() => setGiftsOpen(true)}
                    />
                  ) : null}
                  <HeartButton
                    active={likes > 0 || combo > 0}
                    combo={combo}
                    onPress={tapLike}
                  />
                  <IconButton
                    icon={Forward}
                    label="Compartir"
                    onPress={share}
                  />
                </>
              }
            />
          )}
        </View>
      </Animated.View>

      <HeartsLayer hearts={hearts} onDone={remove} />
      {giftsEnabled ? <GiftOverlay bannersTop={headerTop + 175} /> : null}
      <RoundFinishedBanner me={me} top={headerTop + 50} />
      <RankingAlertBanner top={headerTop + 60} />
      <ChallengeWinDialog />
      <AudienceSheet
        visible={audienceOpen}
        onClose={() => setAudienceOpen(false)}
      />
      <ChallengesSheet
        visible={challengesOpen}
        onClose={() => setChallengesOpen(false)}
      />
      <PlaySheet visible={playOpen} onClose={() => setPlayOpen(false)} />
      {!guest && giftsEnabled ? (
        <GiftSheet
          visible={giftsOpen}
          onClose={() => setGiftsOpen(false)}
          live={live.isLive}
        />
      ) : null}
    </View>
  );
}

/**
 * Corazón con racha estilo TikTok (jugador e invitado): desde el primer toque aparece x1, x2…
 * encima, con un "pop" en cada toque; la racha crece un poco mientras más rápido se toca.
 */
function HeartButton({
  active,
  combo,
  onPress,
}: {
  /** Rojo cuando la sala ya tiene corazones o se está tocando. */
  active: boolean;
  combo: number;
  onPress: () => void;
}) {
  return (
    <View>
      {combo > 0 ? (
        <Animated.View
          key={combo}
          entering={ZoomIn.springify().damping(9).stiffness(260)}
          style={styles.combo}
          pointerEvents="none"
        >
          <AppText
            color="#fff"
            style={[
              styles.comboText,
              { fontSize: 18 + Math.min(combo, 30) * 0.3 },
            ]}
          >
            x{combo}
          </AppText>
        </Animated.View>
      ) : null}
      <IconButton
        icon={Heart}
        label="Me gusta"
        color={active ? '#fe2c55' : '#fff'}
        fill={active ? '#fe2c55' : undefined}
        onPress={onPress}
      />
    </View>
  );
}

function RailButton({
  icon,
  label,
  tone,
  sub,
  dot,
  onPress,
  delay,
  big,
}: {
  icon: LucideIcon;
  label: string;
  tone: string;
  sub?: string;
  dot?: string;
  onPress: () => void;
  delay: number;
  /** Botón principal (Jugar del invitado): más grande y dorado. */
  big?: boolean;
}) {
  return (
    <Animated.View entering={FadeInRight.delay(delay).springify()}>
      <Pressable
        onPress={onPress}
        style={styles.railItem}
        accessibilityRole="button"
        accessibilityLabel={label}
      >
        <View
          style={[
            styles.railIcon,
            { borderColor: tone },
            big && [styles.railBig, { backgroundColor: tone }],
          ]}
        >
          <Icon
            icon={icon}
            size={big ? 24 : 16}
            color={big ? '#1a1300' : '#fff'}
          />
          {dot ? (
            <View style={styles.railDot}>
              <Dot color={dot} size={11} />
            </View>
          ) : null}
        </View>
        <AppText variant="micro" color="#fff" style={styles.shadow}>
          {label}
        </AppText>
        {sub ? (
          <AppText
            variant="micro"
            tone="green"
            numberOfLines={1}
            style={styles.shadow}
          >
            {sub}
          </AppText>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden' },
  layer: { ...StyleSheet.absoluteFill, zIndex: 30 },
  invited: {
    marginHorizontal: space.md,
    marginTop: space.sm,
    backgroundColor: 'rgba(245,183,10,0.15)',
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
  },
  middle: { flex: 1, justifyContent: 'flex-end' },
  rail: {
    position: 'absolute',
    right: space.xs,
    bottom: space.xs,
    width: 54,
    alignItems: 'center',
    gap: space.sm,
  },
  railItem: { width: 54, alignItems: 'center', gap: 2 },
  railIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  railBig: { width: 52, height: 52, borderRadius: 26, borderColor: '#fff' },
  railDot: { position: 'absolute', top: -3, right: -3 },
  guestBar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingBottom: space.xs,
  },
  shadow: { textShadowColor: 'rgba(0,0,0,0.8)', textShadowRadius: 3 },
  waiting: {
    marginHorizontal: space.sm + 2,
    marginBottom: 6,
    borderRadius: radius.lg,
    backgroundColor: 'rgba(0,0,0,0.6)',
    padding: space.md,
  },
  combo: {
    position: 'absolute',
    top: -34,
    alignSelf: 'center',
    minWidth: 60,
    alignItems: 'center',
  },
  comboText: {
    fontWeight: '900',
    fontStyle: 'italic',
    textShadowColor: '#fe2c55',
    textShadowRadius: 6,
  },
});
