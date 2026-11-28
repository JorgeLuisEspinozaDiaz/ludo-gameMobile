import {
  DrawerContentScrollView,
  useDrawerProgress,
  type DrawerContentComponentProps,
} from '@react-navigation/drawer';
import { CommonActions, DrawerActions } from '@react-navigation/native';
import {
  Backpack,
  Bell,
  Camera,
  Coins,
  Crown,
  Dices,
  Gift,
  KeyRound,
  LogOut,
  Radio,
  Star,
  Trophy,
  type LucideIcon,
} from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {
  interpolate,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAccess, useSessionStore } from '@/auth';
import { PlaySheet } from '@/auth/components/PlaySheet';
import { useBackpackStore } from '@/backpack/store/backpackStore';
import { NotificationPermissionCard } from '@/notifications';
import { LeagueBadge, positionOf, useRankingStore } from '@/ranking';
import { useFeedStore } from '@/rooms-feed/store/feedStore';
import { absoluteUrl } from '@/shared/config/app.config';
import { balanceColor, radius, space, useTheme } from '@/shared/theme/theme';
import {
  AnimatedCounter,
  AppText,
  Avatar,
  Badge,
  Button,
  Dialog,
  Icon,
} from '@/shared/ui';
import { useProfilePhoto } from '../hooks/useProfilePhoto';
import { GlobalAccountSheet, OwnerAccessSheet, useOwnerStore } from '@/owner';
import { GiftSheet } from '@/gifts';
import { useLiveRoomStore } from '@/live-room/store/liveRoomStore';
import { ChangePinSheet } from './ChangePinSheet';

/**
 * Menú lateral (ícono de usuario, a la izquierda) de la sala VISIBLE del feed: identidad, saldo,
 * puntos, puesto y liga (cambia al deslizar a otra sala), accesos rápidos, "Mis salas", permiso
 * de avisos y salir de la sala. Sin cuenta en esa sala: invitación a jugar (PIN o pedir acceso).
 * La cabecera y las cifras se animan con el progreso de apertura del Drawer (Reanimated).
 */
export function PlayerDrawerContent(props: DrawerContentComponentProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const progress = useDrawerProgress();
  const session = useSessionStore(s => s.session);
  const tenant = useSessionStore(s => s.tenant);
  const logout = useSessionStore(s => s.logout);
  const tenantKey = useSessionStore(s => s.tenantKey);
  const mySalas = useSessionStore(s => s.mySalas);
  const pending = useSessionStore(s => !!s.pendingRequest);
  const rooms = useFeedStore(s => s.rooms);
  const [playOpen, setPlayOpen] = useState(false);
  const backpack = useBackpackStore(s => s.backpack);
  const ranking = useRankingStore(s => s.ranking);
  const { hasModule } = useAccess();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [photoMenu, setPhotoMenu] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [coinsOpen, setCoinsOpen] = useState(false);
  const [ownerOpen, setOwnerOpen] = useState(false);
  const [globalOpen, setGlobalOpen] = useState(false);
  /** Cuenta global abierta (juega en todas las salas); con corona además ve el panel. */
  const globalIn = useOwnerStore(s => !!s.token);
  const ownerIn = useOwnerStore(s => !!s.token && !!s.account?.isOwner);
  const ownerPending = useOwnerStore(s => s.pending.recharges + s.pending.payouts);
  const isLive = useLiveRoomStore(s => s.live.isLive);
  const photo = useProfilePhoto();
  const avatarUri = absoluteUrl(tenantKey, session?.avatarUrl);
  const position = positionOf(ranking, session?.userId);
  /** Sin foto: abre la galería. Con foto: elegir entre cambiarla o quitarla. */
  const onAvatarPress = () =>
    avatarUri ? setPhotoMenu(true) : void photo.change();

  const headerStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.6, 1], [0, 0.6, 1]),
    transform: [
      { translateX: interpolate(progress.value, [0, 1], [-40, 0]) },
      { scale: interpolate(progress.value, [0, 1], [0.92, 1]) },
    ],
  }));
  const avatarStyle = useAnimatedStyle(() => ({
    transform: [
      { rotate: `${interpolate(progress.value, [0, 1], [-90, 0])}deg` },
      { scale: interpolate(progress.value, [0, 1], [0.5, 1]) },
    ],
  }));
  const listStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: interpolate(progress.value, [0, 1], [24, 0]) }],
  }));

  const go = (name: string, params?: object) =>
    props.navigation.dispatch(CommonActions.navigate({ name, params }));
  const roomName = (key: string) =>
    rooms.find(r => r.subdomain === key)?.name ?? key;
  /**
   * Corona: con cuenta de corona abre el panel; con cuenta global sin corona, su cuenta (cerrar
   * sesión); sin sesión, el acceso (código → usuario).
   */
  const openOwnerPanel = () => {
    props.navigation.dispatch(DrawerActions.closeDrawer());
    go('Owner');
  };
  const onCrown = () =>
    ownerIn ? openOwnerPanel() : globalIn ? setGlobalOpen(true) : setOwnerOpen(true);
  /** "Mis salas": el feed salta a esa sala y el menú se cierra. */
  const openSala = (key: string) => {
    useFeedStore.getState().focusRoom(key);
    go('Feed');
    props.navigation.dispatch(DrawerActions.closeDrawer());
  };
  const items: {
    icon: LucideIcon;
    label: string;
    onPress: () => void;
    show: boolean;
  }[] = [
    {
      icon: Radio,
      label: 'Salas en vivo',
      onPress: () => go('Feed'),
      show: true,
    },
    {
      icon: Backpack,
      label: 'Mi mochila',
      onPress: () => go('Backpack', { screen: 'BackpackHome' }),
      show: !!session && hasModule('wallet'),
    },
    {
      icon: Gift,
      label: 'Premios',
      onPress: () => go('Rewards'),
      show: !!session && (hasModule('rewards') || hasModule('leagues')),
    },
    {
      icon: Trophy,
      label: 'Ranking',
      onPress: () => go('Ranking', { screen: 'RankingHome' }),
      show: !!session,
    },
    {
      icon: Bell,
      label: 'Notificaciones',
      onPress: () => go('Notifications'),
      show: true,
    },
    {
      icon: Coins,
      label: 'Recargar monedas',
      onPress: () => setCoinsOpen(true),
      // Solo en salas con el módulo Regalos.
      show: !!session && !!tenant?.giftsEnabled,
    },
    {
      icon: KeyRound,
      label: 'Cambiar mi PIN',
      onPress: () => setPinOpen(true),
      // Solo jugadores: el equipo de la sala entra con contraseña, no con PIN.
      show: session?.role === 'USER',
    },
  ];

  return (
    <View style={[styles.fill, { backgroundColor: theme.night }]}>
      <DrawerContentScrollView
        {...props}
        contentContainerStyle={{ paddingTop: 0 }}
      >
        <LinearGradient
          colors={[theme.blue, theme.surface]}
          style={[styles.header, { paddingTop: insets.top + space.lg }]}
        >
          {/* Acceso privado: solo un ícono, sin texto (no llama la atención de los jugadores). */}
          <Pressable
            onPress={onCrown}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Acceso privado"
            style={[styles.crown, { top: insets.top + space.sm }]}
          >
            <Icon
              icon={Crown}
              size={18}
              color={globalIn ? theme.goldLight : 'rgba(255,255,255,0.45)'}
            />
            {ownerIn && ownerPending > 0 ? (
              <View style={[styles.crownDot, { backgroundColor: theme.red }]} />
            ) : null}
          </Pressable>
          <Animated.View style={[styles.identity, headerStyle]}>
            <Animated.View style={avatarStyle}>
              <Pressable
                onPress={onAvatarPress}
                disabled={!session || photo.busy}
                accessibilityRole="button"
                accessibilityLabel={
                  avatarUri
                    ? 'Cambiar o quitar tu foto'
                    : 'Subir tu foto de perfil'
                }
                hitSlop={6}
              >
                <Avatar
                  name={session?.displayName ?? '?'}
                  uri={avatarUri}
                  size={64}
                  ring={theme.goldLight}
                />
                {session ? (
                  <View
                    style={[
                      styles.camera,
                      {
                        backgroundColor: theme.gold,
                        borderColor: theme.surface,
                      },
                    ]}
                  >
                    {photo.busy ? (
                      <ActivityIndicator size="small" color={theme.onAccent} />
                    ) : (
                      <Icon icon={Camera} size={13} color={theme.onAccent} />
                    )}
                  </View>
                ) : null}
              </Pressable>
            </Animated.View>
            <View style={styles.flex}>
              <AppText variant="subtitle" numberOfLines={1}>
                {session?.displayName}
              </AppText>
              <AppText variant="caption" tone="muted" numberOfLines={1}>
                @{session?.username} · {tenant?.name}
              </AppText>
              <View style={styles.badges}>
                <LeagueBadge userId={session?.userId} />
                {position ? (
                  <Badge
                    icon={Trophy}
                    text={`#${position} del ranking`}
                    color={theme.goldLight}
                    background="rgba(245,183,10,0.18)"
                  />
                ) : null}
              </View>
            </View>
          </Animated.View>
          {backpack ? (
            <Animated.View style={[styles.stats, headerStyle]}>
              <Stat label="Mochila">
                <AnimatedCounter
                  value={backpack.balanceCents}
                  format="signedSoles"
                  style={[
                    styles.statValue,
                    { color: balanceColor(theme, backpack.balanceCents) },
                  ]}
                />
              </Stat>
              <Stat label="Puntos" icon={Star}>
                <AnimatedCounter
                  value={backpack.points}
                  style={[styles.statValue, { color: theme.goldLight }]}
                />
              </Stat>
              <Stat label="Ranking" icon={Trophy}>
                <AnimatedCounter
                  value={backpack.rankingPoints}
                  style={styles.statValue}
                />
              </Stat>
            </Animated.View>
          ) : null}
        </LinearGradient>

        {!session ? (
          <View style={styles.guest}>
            <AppText variant="bodyStrong">
              {tenant
                ? `Aún no juegas en ${tenant.name}`
                : 'Elige una sala del feed'}
            </AppText>
            <AppText variant="caption" tone="muted">
              {pending
                ? 'Tu solicitud de acceso está en revisión: entrarás solo cuando la aprueben.'
                : 'Entra con tu PIN o pide tu acceso. Tu mochila de esta sala aparecerá aquí.'}
            </AppText>
            {tenant ? (
              <Button
                title={pending ? 'Ver mi solicitud' : 'Jugar'}
                icon={Dices}
                onPress={() => setPlayOpen(true)}
              />
            ) : null}
          </View>
        ) : null}

        <Animated.View style={[styles.list, listStyle]}>
          {items
            .filter(i => i.show)
            .map(i => (
              <Pressable
                key={i.label}
                onPress={i.onPress}
                style={({ pressed }) => [
                  styles.item,
                  pressed && { backgroundColor: 'rgba(255,255,255,0.06)' },
                ]}
                accessibilityRole="button"
              >
                <Icon icon={i.icon} size={19} color={theme.neonLight} />
                <AppText variant="bodyStrong">{i.label}</AppText>
              </Pressable>
            ))}
          {mySalas.length ? (
            <View style={styles.salas}>
              <AppText variant="label" tone="muted" style={styles.salasTitle}>
                MIS SALAS
              </AppText>
              {mySalas.map(key => (
                <Pressable
                  key={key}
                  onPress={() => openSala(key)}
                  style={({ pressed }) => [
                    styles.item,
                    pressed && { backgroundColor: 'rgba(255,255,255,0.06)' },
                  ]}
                  accessibilityRole="button"
                >
                  <Icon
                    icon={Dices}
                    size={18}
                    color={key === tenantKey ? theme.goldLight : theme.muted}
                  />
                  <AppText
                    variant="bodyStrong"
                    color={key === tenantKey ? theme.goldLight : undefined}
                    numberOfLines={1}
                  >
                    {roomName(key)}
                  </AppText>
                </Pressable>
              ))}
            </View>
          ) : null}
          <View style={styles.permission}>
            <NotificationPermissionCard compact />
          </View>
        </Animated.View>
      </DrawerContentScrollView>

      <View
        style={[
          styles.footer,
          { paddingBottom: insets.bottom + space.md, borderColor: theme.line },
        ]}
      >
        {session ? (
          <Pressable
            onPress={() => setConfirmLogout(true)}
            style={styles.item}
            accessibilityRole="button"
          >
            <Icon icon={LogOut} size={18} color={theme.red} />
            <AppText variant="bodyStrong" color={theme.red} numberOfLines={1}>
              Salir de {tenant?.name ?? 'esta sala'}
            </AppText>
          </Pressable>
        ) : null}
      </View>
      <PlaySheet visible={playOpen} onClose={() => setPlayOpen(false)} />
      <ChangePinSheet visible={pinOpen} onClose={() => setPinOpen(false)} />
      <OwnerAccessSheet
        visible={ownerOpen}
        onClose={() => setOwnerOpen(false)}
        onSignedIn={openOwnerPanel}
      />
      <GlobalAccountSheet visible={globalOpen} onClose={() => setGlobalOpen(false)} />
      {session ? (
        <GiftSheet
          visible={coinsOpen}
          onClose={() => setCoinsOpen(false)}
          live={isLive}
          initialView="recharge"
        />
      ) : null}

      <Dialog
        visible={photoMenu}
        onClose={() => setPhotoMenu(false)}
        title="Tu foto de perfil"
        message="Se ve en tu menú y junto a tus mensajes del chat de esta sala."
        confirmLabel="Cambiar foto"
        onConfirm={() => {
          setPhotoMenu(false);
          void photo.change();
        }}
      >
        <Button
          title="Quitar foto"
          variant="ghost"
          onPress={() => {
            setPhotoMenu(false);
            void photo.remove();
          }}
        />
      </Dialog>

      <Dialog
        visible={confirmLogout}
        onClose={() => setConfirmLogout(false)}
        title={`Salir de ${tenant?.name ?? 'esta sala'}`}
        message="Si sales, la próxima vez tendrás que ingresar con el PIN de 6 dígitos de tu cuenta en esta sala. Así también liberas tu sesión para entrar desde la web. Tus otras salas siguen abiertas."
        confirmLabel="Sí, salir"
        confirmVariant="danger"
        cancelLabel="Seguir en la sala"
        onConfirm={() => {
          setConfirmLogout(false);
          void logout();
        }}
      />
    </View>
  );
}

function Stat({
  label,
  icon,
  children,
}: {
  label: string;
  icon?: LucideIcon;
  children: ReactNode;
}) {
  const theme = useTheme();
  return (
    <View style={styles.stat}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
        {icon ? <Icon icon={icon} size={10} color={theme.muted} /> : null}
        <AppText variant="micro" tone="muted">
          {label.toUpperCase()}
        </AppText>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  crown: { position: 'absolute', right: space.md, zIndex: 2, padding: 4 },
  crownDot: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  fill: { flex: 1 },
  flex: { flex: 1 },
  header: {
    paddingHorizontal: space.lg,
    paddingBottom: space.lg,
    gap: space.lg,
    borderBottomRightRadius: radius.xl,
  },
  identity: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  camera: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 },
  stats: { flexDirection: 'row', gap: space.sm },
  stat: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: radius.md,
    paddingVertical: space.sm,
    paddingHorizontal: space.sm,
    gap: 2,
  },
  statValue: { color: '#fff', fontSize: 15, fontWeight: '900' },
  list: { paddingVertical: space.sm },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  permission: { paddingHorizontal: space.lg, paddingTop: space.sm },
  guest: { padding: space.lg, gap: space.sm },
  salas: { paddingTop: space.sm },
  salasTitle: { paddingHorizontal: space.lg, paddingBottom: space.xs },
  footer: { borderTopWidth: 1, paddingTop: space.xs },
});
