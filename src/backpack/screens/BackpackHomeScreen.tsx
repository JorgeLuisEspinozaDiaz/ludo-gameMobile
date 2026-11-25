import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import {
  CalendarCheck,
  ListOrdered,
  Sparkles,
  Users,
} from 'lucide-react-native';
import { ActivityIndicator } from 'react-native';
import type { BackpackStackParamList } from '@/app/navigation/types';
import { useAccess } from '@/auth';
import { MenuButton } from '@/player-profile/components/MenuButton';
import { LeagueProgress } from '@/ranking';
import { formatSoles } from '@/shared/lib/money';
import { useTheme } from '@/shared/theme/theme';
import {
  Badge,
  Icon,
  ListItem,
  NoticeBanner,
  ScreenTemplate,
  Surface,
} from '@/shared/ui';
import { useBonuses } from '../api/backpackQueries';
import { BalanceCard } from '../components/BalanceCard';
import { WithdrawCard } from '../components/WithdrawCard';
import { useBackpackStore } from '../store/backpackStore';

/** Mochila (port de UserBackpack): saldo, cobro, liga y accesos a movimientos, bonos y referidos. */
export function BackpackHomeScreen() {
  const theme = useTheme();
  const navigation =
    useNavigation<StackNavigationProp<BackpackStackParamList>>();
  const backpack = useBackpackStore(s => s.backpack);
  const { hasModule } = useAccess();
  const { data: bonus, refetch, isRefetching } = useBonuses();

  if (!backpack) {
    return (
      <ScreenTemplate title="Mi mochila" headerLeft={<MenuButton />}>
        <ActivityIndicator color={theme.goldLight} />
      </ScreenTemplate>
    );
  }
  const welcome = bonus?.welcome;
  const bonusBalance =
    backpack.bonusBalanceCents || welcome?.bonusBalanceCents || 0;

  return (
    <ScreenTemplate
      title="Mi mochila"
      subtitle="Saldo, cobros, bonos y referidos"
      headerLeft={<MenuButton />}
      onRefresh={() => void refetch()}
      refreshing={isRefetching}
    >
      <BalanceCard backpack={backpack} />
      {backpack.balanceCents < 0 ? (
        <NoticeBanner
          tone="red"
          text={`Yapea o plinea ${formatSoles(
            backpack.balanceCents,
          )} al organizador para no perder tus casillas.`}
        />
      ) : null}
      <WithdrawCard balanceCents={backpack.withdrawableBalanceCents} />
      {bonusBalance > 0 ? (
        <NoticeBanner
          tone="violet"
          text={`Bono para jugar: ${formatSoles(
            bonusBalance,
          )} (no se retira; se usa al comprar casillas).`}
        />
      ) : null}
      {hasModule('leagues') ? (
        <LeagueProgress
          userId={backpack.userId}
          rankingPoints={backpack.rankingPoints}
        />
      ) : null}

      <Surface padded={false}>
        <ListItem
          chevron
          title="Cuenta"
          subtitle="Compras por pagar y movimientos"
          leading={
            <Icon icon={ListOrdered} size={20} color={theme.neonLight} />
          }
          trailing={
            backpack.pendingPurchases.length ? (
              <Badge
                text={`${backpack.pendingPurchases.length} por pagar`}
                color={theme.goldLight}
                background="rgba(245,183,10,0.15)"
              />
            ) : null
          }
          onPress={() => navigation.navigate('Movements')}
        />
        {welcome?.enabled || bonus?.enabled ? (
          <ListItem
            chevron
            title="Bonos"
            subtitle="Bienvenida y asistencia semanal"
            leading={
              <Icon
                icon={welcome?.claimable ? Sparkles : CalendarCheck}
                size={20}
                color="#c4b5fd"
              />
            }
            trailing={
              welcome?.claimable || (bonus?.estimatedBonusCents ?? 0) > 0 ? (
                <Badge
                  text="Por cobrar"
                  color="#ddd6fe"
                  background="rgba(139,92,246,0.25)"
                />
              ) : null
            }
            onPress={() => navigation.navigate('Bonuses')}
          />
        ) : null}
        {bonus?.referralCode ? (
          <ListItem
            chevron
            title="Referidos"
            subtitle="Invita amigos y gana comisión"
            leading={<Icon icon={Users} size={20} color={theme.goldLight} />}
            onPress={() => navigation.navigate('Referrals')}
          />
        ) : null}
      </Surface>
    </ScreenTemplate>
  );
}
