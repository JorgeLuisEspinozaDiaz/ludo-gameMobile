import type { DrawerNavigationProp } from '@react-navigation/drawer';
import { useNavigation } from '@react-navigation/native';
import {
  Backpack,
  Clock,
  Dices,
  Flame,
  Forward,
  Heart,
  History,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Pressable, Share, StyleSheet, View } from 'react-native';
import Animated, { FadeInRight, ZoomIn } from 'react-native-reanimated';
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
import { RankingAlertBanner, useLiveRounds } from '@/ranking';
import { watchUrlFor } from '@/shared/config/app.config';
import { metaOf } from '@/shared/lib/ludo';
import { radius, space, useTheme } from '@/shared/theme/theme';
import { AppText, Dot, Icon, IconButton, useToastOffset } from '@/shared/ui';
import { AudienceSheet } from '../components/AudienceSheet';
import { ChatOverlay } from '../components/ChatOverlay';
import { CommentBar } from '../components/CommentBar';
import { HeartsLayer, useHearts } from '../components/HeartsLayer';
import { LiveHeader } from '../components/LiveHeader';
import { LiveStage } from '../components/LiveStage';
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
  const tenantKey = useSessionStore(s => s.tenantKey);
  const round = useBoardStore(s => s.round);
  const live = useLiveRoomStore(s => s.live);
  const invitedBy = useLiveRoomStore(s => s.invitedBy);
  const sendLikes = useLiveRoomStore(s => s.sendLikes);
  const [audienceOpen, setAudienceOpen] = useState(false);
  const [challengesOpen, setChallengesOpen] = useState(false);
  const game = gameOf(tenant?.game);
  const bingoMachine = tenant?.bingoMachineEnabled !== false;
  const { rounds } = useLiveRounds(hasModule('rounds'));
  const challenge =
    useRoomChallenges(hasModule('challenges')).data?.active[0] ?? null;

  // ── Me gusta: el total es de toda la sala; mis toques se ven al instante y se envían en lotes. ──
  const { hearts, spawn, remove } = useHearts();
  const serverLikes = live.likes ?? 0;
  const unsent = useRef(0);
  const inflight = useRef(0);
  const flushTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevServer = useRef(serverLikes);
  const [mineLikes, setMineLikes] = useState(0);
  const [combo, setCombo] = useState(0);
  const comboTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const others = serverLikes - prevServer.current - inflight.current;
    prevServer.current = serverLikes;
    inflight.current = 0;
    setMineLikes(unsent.current);
    if (others > 0) spawn(Math.min(others, 4));
  }, [serverLikes, spawn]);

  const tapLike = () => {
    spawn(1);
    unsent.current += 1;
    setMineLikes(n => n + 1);
    if (!flushTimer.current) {
      flushTimer.current = setTimeout(() => {
        flushTimer.current = null;
        const count = unsent.current;
        unsent.current = 0;
        if (count > 0) {
          inflight.current += count;
          sendLikes(count);
        }
      }, 450);
    }
    setCombo(c => c + 1);
    if (comboTimer.current) clearTimeout(comboTimer.current);
    comboTimer.current = setTimeout(() => setCombo(0), 1200);
  };
  const likes = serverLikes + mineLikes;

  const share = () => {
    if (!tenantKey) return;
    const url = watchUrlFor(tenantKey);
    void Share.share({
      message: `Mira el en vivo de ${tenant?.name ?? 'LudoLive'} 🎲 ${url}`,
      url,
      title: tenant?.name ?? 'LudoLive',
    }).catch(() => undefined);
  };

  const showBoard = !guest && hasModule('rounds');
  const bingoDraw = game === 'bingo' && bingoMachine && !!round?.draw;
  const latestWinner = rounds[0]?.winnerColor ?? null;
  const headerTop = insets.top + 6;
  // Avisos bajo la cabecera del en vivo (el ToastHost es uno solo, en la raíz de la app).
  useToastOffset(44);

  return (
    <View style={[styles.root, { backgroundColor: theme.night }]}>
      {hasModule('live') ? <LiveStage controlsTop={headerTop + 48} /> : null}

      <View
        style={[
          styles.layer,
          { paddingTop: headerTop, paddingBottom: insets.bottom + space.sm },
        ]}
        pointerEvents="box-none"
      >
        <LiveHeader
          likes={likes}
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
            <HeartButton likes={likes} combo={combo} onPress={tapLike} />
            <IconButton icon={Forward} label="Compartir" onPress={share} />
          </View>
        ) : (
        <CommentBar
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
              <View>
                {combo > 1 ? (
                  <Animated.View
                    key={combo}
                    entering={ZoomIn.springify()}
                    style={styles.combo}
                  >
                    <AppText
                      variant="subtitle"
                      color="#f9a8d4"
                      style={{ fontStyle: 'italic' }}
                    >
                      x{combo}
                    </AppText>
                  </Animated.View>
                ) : null}
                <IconButton
                  icon={Heart}
                  label={`Me gusta (${likes})`}
                  color={likes > 0 ? '#fe2c55' : '#fff'}
                  fill={likes > 0 ? '#fe2c55' : undefined}
                  onPress={tapLike}
                />
              </View>
              <IconButton icon={Forward} label="Compartir" onPress={share} />
            </>
          }
        />
        )}
      </View>

      <HeartsLayer hearts={hearts} onDone={remove} />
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
    </View>
  );
}

/** Corazón con racha (x3…) para el invitado, igual que el de la barra del jugador. */
function HeartButton({
  likes,
  combo,
  onPress,
}: {
  likes: number;
  combo: number;
  onPress: () => void;
}) {
  return (
    <View>
      {combo > 1 ? (
        <Animated.View
          key={combo}
          entering={ZoomIn.springify()}
          style={styles.combo}
        >
          <AppText
            variant="subtitle"
            color="#f9a8d4"
            style={{ fontStyle: 'italic' }}
          >
            x{combo}
          </AppText>
        </Animated.View>
      ) : null}
      <IconButton
        icon={Heart}
        label={`Me gusta (${likes})`}
        color={likes > 0 ? '#fe2c55' : '#fff'}
        fill={likes > 0 ? '#fe2c55' : undefined}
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
  combo: { position: 'absolute', top: -30, alignSelf: 'center' },
});
