import {
  CardStyleInterpolators,
  createStackNavigator,
  TransitionSpecs,
} from '@react-navigation/stack';
import {
  BackpackHomeScreen,
  BonusesScreen,
  MovementsScreen,
  ReferralsScreen,
} from '@/backpack';
import {
  RankingScreen,
  RoundDetailScreen,
  RoundsHistoryScreen,
} from '@/ranking';
import type { BackpackStackParamList, RankingStackParamList } from './types';

/**
 * Stacks (JS, @react-navigation/stack) dentro de las pestañas: transición horizontal con gesto
 * de volver deslizando, igual en Android e iOS.
 */
const stackOptions = {
  headerShown: false,
  gestureEnabled: true,
  cardStyleInterpolator: CardStyleInterpolators.forHorizontalIOS,
  transitionSpec: {
    open: TransitionSpecs.TransitionIOSSpec,
    close: TransitionSpecs.TransitionIOSSpec,
  },
} as const;

const Ranking = createStackNavigator<RankingStackParamList>();

export function RankingStack() {
  return (
    <Ranking.Navigator screenOptions={stackOptions}>
      <Ranking.Screen name="RankingHome" component={RankingScreen} />
      <Ranking.Screen name="RoundsHistory" component={RoundsHistoryScreen} />
      <Ranking.Screen name="RoundDetail" component={RoundDetailScreen} />
    </Ranking.Navigator>
  );
}

const Backpack = createStackNavigator<BackpackStackParamList>();

export function BackpackStack() {
  return (
    <Backpack.Navigator screenOptions={stackOptions}>
      <Backpack.Screen name="BackpackHome" component={BackpackHomeScreen} />
      <Backpack.Screen name="Movements" component={MovementsScreen} />
      <Backpack.Screen name="Bonuses" component={BonusesScreen} />
      <Backpack.Screen name="Referrals" component={ReferralsScreen} />
    </Backpack.Navigator>
  );
}
