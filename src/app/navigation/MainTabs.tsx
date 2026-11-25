import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  Backpack,
  Gift,
  Radio,
  Trophy,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';
import { useAccess } from '@/auth';
import { useBackpackStore } from '@/backpack';
import { LiveRoomScreen } from '@/live-room';
import { RewardsScreen, useRewardsStore } from '@/rewards';
import { mix, useTheme } from '@/shared/theme/theme';
import { BackpackStack, RankingStack } from './stacks';
import type { MainTabParamList } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();

/** Ícono de pestaña que rebota al enfocarse (Reanimated). */
function TabIcon({
  icon: Glyph,
  color,
  focused,
}: {
  icon: LucideIcon;
  color: string;
  focused: boolean;
}) {
  const scale = useSharedValue(1);
  useEffect(() => {
    if (focused)
      scale.value = withSequence(
        withSpring(1.25, { stiffness: 500 }),
        withSpring(1, { damping: 8 }),
      );
  }, [focused, scale]);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  return (
    <Animated.View style={style}>
      <Glyph size={22} color={color} strokeWidth={focused ? 2.6 : 2} />
    </Animated.View>
  );
}

type TabIconProps = { color: string; focused: boolean };
// Fuera del componente: React Navigation no recrea los íconos en cada render.
const liveIcon = (p: TabIconProps) => <TabIcon icon={Radio} {...p} />;
const backpackIcon = (p: TabIconProps) => <TabIcon icon={Backpack} {...p} />;
const rewardsIcon = (p: TabIconProps) => <TabIcon icon={Gift} {...p} />;
const rankingIcon = (p: TabIconProps) => <TabIcon icon={Trophy} {...p} />;

/** Pestañas del jugador: En vivo · Mochila · Premios · Ranking. */
export function MainTabs() {
  const theme = useTheme();
  const { hasModule } = useAccess();
  const balance = useBackpackStore(s => s.backpack?.balanceCents ?? 0);
  const points = useBackpackStore(s => s.backpack?.points ?? 0);
  const affordable = useRewardsStore(
    s =>
      s.rewards.filter(r => r.remaining !== 0 && r.pointsCost <= points).length,
  );

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.goldLight,
        tabBarInactiveTintColor: theme.muted,
        tabBarStyle: [
          styles.bar,
          {
            backgroundColor: mix(theme.night, '#000000', 0.35),
            borderTopColor: theme.line,
          },
        ],
        tabBarLabelStyle: styles.label,
        tabBarHideOnKeyboard: true,
        animation: 'shift',
      }}
    >
      <Tab.Screen
        name="Live"
        component={LiveRoomScreen}
        options={{ title: 'En vivo', tabBarIcon: liveIcon }}
      />
      {hasModule('wallet') ? (
        <Tab.Screen
          name="Backpack"
          component={BackpackStack}
          options={{
            title: 'Mochila',
            tabBarIcon: backpackIcon,
            tabBarBadge: balance < 0 ? '!' : undefined,
            tabBarBadgeStyle: { backgroundColor: theme.red },
          }}
        />
      ) : null}
      {hasModule('rewards') || hasModule('leagues') ? (
        <Tab.Screen
          name="Rewards"
          component={RewardsScreen}
          options={{
            title: 'Premios',
            tabBarIcon: rewardsIcon,
            tabBarBadge: affordable > 0 ? affordable : undefined,
            tabBarBadgeStyle: { backgroundColor: theme.green },
          }}
        />
      ) : null}
      <Tab.Screen
        name="Ranking"
        component={RankingStack}
        options={{ title: 'Ranking', tabBarIcon: rankingIcon }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    borderTopWidth: StyleSheet.hairlineWidth,
    elevation: 0,
  },
  label: { fontSize: 11, fontWeight: '800' },
});
