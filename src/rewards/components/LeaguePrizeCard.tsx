import Slider from '@react-native-community/slider';
import { HandCoins, Hourglass, Trophy } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { useAccess } from '@/auth';
import { rangeLabel } from '@/ranking';
import { fmtInt, formatDateTime, formatSoles } from '@/shared/lib/money';
import { inkOn, space, useTheme } from '@/shared/theme/theme';
import {
  AppText,
  Badge,
  Button,
  EmptyState,
  ListItem,
  NoticeBanner,
  ProgressBar,
  StatTile,
  Surface,
} from '@/shared/ui';
import {
  leagueAmountFor,
  useLeagueRequest,
  useMyLeague,
} from '../api/rewardsQueries';

const STATUS = {
  PENDING: { label: 'En revisión', color: '#ffd95a' },
  APPROVED: { label: 'Aprobado', color: '#10d48e' },
  REJECTED: { label: 'Rechazado', color: '#fca5a5' },
} as const;

/**
 * Retiro proporcional del premio de la liga: la liga sale del PUESTO en el ranking (top 10); el
 * monto, de los puntos DISPONIBLES. Retirar descuenta disponibles (al aprobarse), nunca el ranking.
 */
export function LeaguePrizeCard() {
  const theme = useTheme();
  const { can } = useAccess();
  const { data, isLoading } = useMyLeague();
  const request = useLeagueRequest();
  const [picked, setPicked] = useState<number | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  if (isLoading) return <ActivityIndicator color={theme.goldLight} />;
  if (!data?.league)
    return (
      <EmptyState
        icon={Trophy}
        message="Aún no estás en una liga. ¡Sigue jugando y sumando puntos para entrar a una y ganar su premio!"
      />
    );
  const { league, prize, pending } = data;
  const max = prize?.usablePoints ?? 0;
  const usePoints = Math.min(picked ?? max, max);
  const locked = league.redeemEnabled === false || league.targetPoints < 1;
  const amount = leagueAmountFor(league, usePoints);
  const percent =
    league.targetPoints > 0
      ? Math.min(100, (data.availablePoints / league.targetPoints) * 100)
      : 0;

  return (
    <Surface tint={league.color} style={{ gap: space.md }}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          gap: space.sm,
        }}
      >
        <View style={{ gap: 4, flex: 1 }}>
          <AppText variant="label" tone="muted">
            PREMIO DE TU LIGA
          </AppText>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Badge
              text={league.name}
              color={inkOn(league.color)}
              background={league.color}
            />
            <AppText variant="micro" tone="muted">
              {rangeLabel(league)} del ranking
            </AppText>
          </View>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <AppText variant="micro" tone="muted">
            Premio máximo
          </AppText>
          <AppText variant="subtitle">{formatSoles(league.prizeCents)}</AppText>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        <StatTile
          label="Puesto"
          value={data.position ? `#${data.position}` : '—'}
          hint={`${fmtInt(data.rankingPoints)} pts de ranking`}
        />
        <StatTile
          label="Disponibles"
          value={fmtInt(data.availablePoints)}
          hint={
            league.targetPoints > 0
              ? `de ${fmtInt(league.targetPoints)}`
              : undefined
          }
        />
        <StatTile
          label="Puedes retirar"
          value={formatSoles(prize?.amountCents ?? 0)}
          hint={`${prize?.percent ?? 0}%`}
          color={theme.green}
        />
      </View>
      <View style={{ gap: 4 }}>
        <AppText variant="micro" tone="muted">
          Avance del premio · {percent.toFixed(0)}%
        </AppText>
        <ProgressBar value={percent} color={league.color} />
        {data.nextLeague ? (
          <AppText variant="micro" tone="faint">
            {fmtInt(data.toNextLeague)} pts de ranking para subir a{' '}
            {data.nextLeague.name} ({formatSoles(data.nextLeague.prizeCents)})
          </AppText>
        ) : null}
      </View>

      {pending ? (
        <NoticeBanner
          icon={Hourglass}
          text={`Solicitud de ${formatSoles(pending.amountCents)} (${
            pending.points
          } pts) en revisión desde ${formatDateTime(pending.createdAt)}.`}
        />
      ) : !can('leagues:redeem') ? null : locked ? (
        <NoticeBanner
          tone="muted"
          icon={Hourglass}
          text="El cobro de esta liga aún no está habilitado. El organizador te avisará cuando puedas cobrar."
        />
      ) : max < 1 ? (
        <AppText variant="caption" tone="muted">
          Suma puntos jugando para poder retirar parte del premio.
        </AppText>
      ) : confirming ? (
        <View style={{ gap: space.sm }}>
          <AppText variant="body">
            Vas a solicitar{' '}
            <AppText variant="bodyStrong">{formatSoles(amount)}</AppText> usando{' '}
            {usePoints} puntos disponibles. Tus {data.rankingPoints} puntos de
            ranking y tu puesto no cambian.
          </AppText>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <Button
              size="sm"
              variant="ghost"
              title="Cancelar"
              onPress={() => setConfirming(false)}
              style={{ flex: 1 }}
            />
            <Button
              size="sm"
              title="Confirmar solicitud"
              loading={request.isPending}
              onPress={() =>
                request.mutate(
                  { points: usePoints, amountCents: amount },
                  { onSettled: () => setConfirming(false) },
                )
              }
              style={{ flex: 1 }}
            />
          </View>
        </View>
      ) : (
        <View style={{ gap: space.xs + 2 }}>
          <AppText variant="caption" tone="muted">
            Puntos a usar: <AppText variant="bodyStrong">{usePoints}</AppText> →{' '}
            <AppText variant="bodyStrong" tone="green">
              {formatSoles(amount)}
            </AppText>
          </AppText>
          <Slider
            minimumValue={1}
            maximumValue={Math.max(1, max)}
            step={1}
            value={usePoints}
            onValueChange={v => setPicked(Math.round(v))}
            minimumTrackTintColor={theme.gold}
            maximumTrackTintColor="rgba(255,255,255,0.2)"
            thumbTintColor={theme.goldLight}
            accessibilityLabel="Puntos a usar"
          />
          <Button
            icon={HandCoins}
            title={`Solicitar ${formatSoles(amount)}`}
            disabled={usePoints < 1 || amount < 1}
            onPress={() => setConfirming(true)}
          />
        </View>
      )}

      {data.history.length ? (
        <View style={{ gap: space.xs + 2 }}>
          <Pressable onPress={() => setShowHistory(v => !v)}>
            <AppText variant="bodyStrong" color="#7dd3fc">
              {showHistory
                ? 'Ocultar mis retiros'
                : `Ver mis retiros (${data.history.length})`}
            </AppText>
          </Pressable>
          {showHistory ? (
            <Surface padded={false}>
              {data.history.map(r => (
                <ListItem
                  key={r.id}
                  title={`${formatSoles(r.amountCents)} · ${r.points} pts`}
                  subtitle={`${formatDateTime(r.createdAt)} · ${r.leagueName}${
                    r.status === 'REJECTED' && r.note ? ` · ${r.note}` : ''
                  }`}
                  trailing={
                    <Badge
                      text={STATUS[r.status].label}
                      color={STATUS[r.status].color}
                      background="rgba(255,255,255,0.08)"
                    />
                  }
                />
              ))}
            </Surface>
          ) : null}
        </View>
      ) : null}
    </Surface>
  );
}
