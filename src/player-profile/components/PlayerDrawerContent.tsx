import {
  DrawerContentScrollView,
  useDrawerProgress,
  type DrawerContentComponentProps,
} from '@react-navigation/drawer';
import { CommonActions } from '@react-navigation/native';
import {
  ArrowLeftRight,
  Backpack,
  Bell,
  Gift,
  LogOut,
  Radio,
  Star,
  Trophy,
  type LucideIcon,
} from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {
  interpolate,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAccess, useSessionStore } from '@/auth';
import { useBackpackStore } from '@/backpack/store/backpackStore';
import { NotificationPermissionCard } from '@/notifications';
import { LeagueBadge, positionOf, useRankingStore } from '@/ranking';
import { FIXED_TENANT } from '@/shared/config/app.config';
import { balanceColor, radius, space, useTheme } from '@/shared/theme/theme';
import {
  AnimatedCounter,
  AppText,
  Avatar,
  Badge,
  Dialog,
  Icon,
} from '@/shared/ui';

/**
 * Menú lateral con la información del jugador: identidad (la misma de la web), saldo, puntos,
 * puesto y liga, accesos rápidos, permiso de avisos y salir. La cabecera y las cifras se animan
 * con el progreso de apertura del Drawer (Reanimated en el hilo de UI).
 */
export function PlayerDrawerContent(props: DrawerContentComponentProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const progress = useDrawerProgress();
  const session = useSessionStore(s => s.session);
  const tenant = useSessionStore(s => s.tenant);
  const logout = useSessionStore(s => s.logout);
  const leaveTenant = useSessionStore(s => s.leaveTenant);
  const backpack = useBackpackStore(s => s.backpack);
  const ranking = useRankingStore(s => s.ranking);
  const { hasModule } = useAccess();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const position = positionOf(ranking, session?.userId);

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
  const items: {
    icon: LucideIcon;
    label: string;
    onPress: () => void;
    show: boolean;
  }[] = [
    {
      icon: Radio,
      label: 'Sala en vivo',
      onPress: () => go('Home', { screen: 'Live' }),
      show: true,
    },
    {
      icon: Backpack,
      label: 'Mi mochila',
      onPress: () =>
        go('Home', { screen: 'Backpack', params: { screen: 'BackpackHome' } }),
      show: hasModule('wallet'),
    },
    {
      icon: Gift,
      label: 'Premios',
      onPress: () => go('Home', { screen: 'Rewards' }),
      show: hasModule('rewards') || hasModule('leagues'),
    },
    {
      icon: Trophy,
      label: 'Ranking',
      onPress: () =>
        go('Home', { screen: 'Ranking', params: { screen: 'RankingHome' } }),
      show: true,
    },
    {
      icon: Bell,
      label: 'Notificaciones',
      onPress: () => go('Notifications'),
      show: true,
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
          <Animated.View style={[styles.identity, headerStyle]}>
            <Animated.View style={avatarStyle}>
              <Avatar
                name={session?.displayName ?? '?'}
                size={64}
                ring={theme.goldLight}
              />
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
        {!FIXED_TENANT ? (
          <Pressable
            onPress={() => void leaveTenant()}
            style={styles.item}
            accessibilityRole="button"
          >
            <Icon icon={ArrowLeftRight} size={18} color="#7dd3fc" />
            <AppText variant="bodyStrong" color="#7dd3fc">
              Cambiar de sala
            </AppText>
          </Pressable>
        ) : null}
        <Pressable
          onPress={() => setConfirmLogout(true)}
          style={styles.item}
          accessibilityRole="button"
        >
          <Icon icon={LogOut} size={18} color={theme.red} />
          <AppText variant="bodyStrong" color={theme.red}>
            Cerrar sesión
          </AppText>
        </Pressable>
      </View>

      <Dialog
        visible={confirmLogout}
        onClose={() => setConfirmLogout(false)}
        title="Cerrar sesión"
        message="Si sales, la próxima vez tendrás que ingresar con el PIN de 6 dígitos de tu cuenta. Así también liberas tu sesión para entrar desde la web."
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
  fill: { flex: 1 },
  flex: { flex: 1 },
  header: {
    paddingHorizontal: space.lg,
    paddingBottom: space.lg,
    gap: space.lg,
    borderBottomRightRadius: radius.xl,
  },
  identity: { flexDirection: 'row', alignItems: 'center', gap: space.md },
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
  footer: { borderTopWidth: 1, paddingTop: space.xs },
});
