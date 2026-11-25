import { Gift, History, Star } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { useAccess } from '@/auth';
import { useBackpackStore } from '@/backpack/store/backpackStore';
import { MenuButton } from '@/player-profile/components/MenuButton';
import { fmtInt, formatDateTime } from '@/shared/lib/money';
import { space, useTheme } from '@/shared/theme/theme';
import type { RedemptionStatus, Reward } from '@/shared/types/api';
import {
  AppText,
  Badge,
  EmptyState,
  ListItem,
  ScreenTemplate,
  SegmentedTabs,
  Surface,
} from '@/shared/ui';
import { useRedeemReward } from '../api/rewardsQueries';
import { LeaguePrizeCard } from '../components/LeaguePrizeCard';
import { RewardCard } from '../components/RewardCard';
import { useRewardsStore } from '../store/rewardsStore';

const STATUS: Record<
  RedemptionStatus,
  { label: string; color: string; bg: string }
> = {
  COMPLETED: {
    label: 'Acreditado',
    color: '#10d48e',
    bg: 'rgba(16,212,142,0.15)',
  },
  PENDING: {
    label: 'Por entregar',
    color: '#ffd95a',
    bg: 'rgba(245,183,10,0.15)',
  },
  DELIVERED: {
    label: 'Entregado',
    color: '#10d48e',
    bg: 'rgba(16,212,142,0.15)',
  },
  CANCELLED: {
    label: 'Cancelado',
    color: '#cbd5e1',
    bg: 'rgba(100,116,139,0.4)',
  },
};

type Section = 'league' | 'balance' | 'items' | 'mine';

/** Premios (port de RewardsCatalog): premio de liga, canjes por saldo, recompensas y mis canjes. */
export function RewardsScreen() {
  const theme = useTheme();
  const { hasModule } = useAccess();
  const rewards = useRewardsStore(s => s.rewards);
  const backpack = useBackpackStore(s => s.backpack);
  const redeem = useRedeemReward();
  const showLeague = hasModule('leagues');
  const [section, setSection] = useState<Section>(
    showLeague ? 'league' : 'balance',
  );
  const current: Section =
    !showLeague && section === 'league' ? 'balance' : section;
  const points = backpack?.points ?? 0;
  const mine = backpack?.redemptions ?? [];
  const balanceRewards = rewards.filter(r => r.type === 'BALANCE');
  const itemRewards = rewards.filter(r => r.type !== 'BALANCE');

  const list = (items: Reward[], empty: string) =>
    items.length === 0 ? (
      <EmptyState icon={Gift} message={empty} />
    ) : (
      items.map((r, i) => (
        <RewardCard
          key={r.id}
          reward={r}
          index={i}
          points={points}
          busy={redeem.isPending && redeem.variables?.id === r.id}
          onRedeem={() => redeem.mutate(r)}
        />
      ))
    );

  return (
    <ScreenTemplate
      title="Premios"
      subtitle="Tu liga, saldo y recompensas"
      headerLeft={<MenuButton />}
      headerRight={
        <Badge
          icon={Star}
          text={fmtInt(points)}
          color={theme.goldLight}
          background="rgba(245,183,10,0.2)"
        />
      }
    >
      <SegmentedTabs
        value={current}
        onChange={setSection}
        tabs={[
          ...(showLeague ? [{ key: 'league' as const, label: 'Liga' }] : []),
          {
            key: 'balance' as const,
            label: 'Saldo',
            badge: balanceRewards.length ? String(balanceRewards.length) : null,
          },
          {
            key: 'items' as const,
            label: 'Recompensas',
            badge: itemRewards.length ? String(itemRewards.length) : null,
          },
          {
            key: 'mine' as const,
            label: 'Mis canjes',
            badge: mine.length ? String(mine.length) : null,
          },
        ]}
      />
      <View style={{ gap: space.md }}>
        {current === 'league' ? <LeaguePrizeCard /> : null}
        {current === 'balance'
          ? list(
              balanceRewards,
              'El organizador aún no publicó canjes de saldo. ¡Sigue sumando puntos!',
            )
          : null}
        {current === 'items'
          ? list(
              itemRewards,
              'El organizador aún no publicó recompensas. ¡Sigue sumando puntos!',
            )
          : null}
        {current === 'mine' ? (
          mine.length === 0 ? (
            <EmptyState icon={History} message="Todavía no canjeaste nada." />
          ) : (
            <Surface padded={false}>
              {mine.map(m => (
                <ListItem
                  key={m.id}
                  title={m.rewardTitle}
                  subtitle={`${formatDateTime(m.createdAt)} · ${fmtInt(
                    m.pointsSpent,
                  )} pts`}
                  trailing={
                    <Badge
                      text={STATUS[m.status].label}
                      color={STATUS[m.status].color}
                      background={STATUS[m.status].bg}
                    />
                  }
                />
              ))}
            </Surface>
          )
        ) : null}
      </View>
      {!backpack ? (
        <AppText variant="caption" tone="faint" align="center">
          Conectando con la sala…
        </AppText>
      ) : null}
    </ScreenTemplate>
  );
}
