import { CalendarCheck, Gift, Sparkles } from 'lucide-react-native';
import { View } from 'react-native';
import { formatDate, formatSignedSoles, formatSoles } from '@/shared/lib/money';
import { space, useTheme } from '@/shared/theme/theme';
import {
  AppText,
  Button,
  Icon,
  NoticeBanner,
  ProgressBar,
  StatTile,
  Surface,
} from '@/shared/ui';
import {
  useClaimAttendance,
  useClaimWelcome,
  type BonusStatus,
} from '../api/backpackQueries';
import { AttendanceCalendar } from './AttendanceCalendar';

/** Bono de bienvenida: una vez, al llegar al gasto mínimo (solo para jugar). */
export function WelcomeBonusCard({
  welcome,
}: {
  welcome: NonNullable<BonusStatus['welcome']>;
}) {
  const claim = useClaimWelcome();
  return (
    <Surface tint="#8b5cf6" style={{ gap: space.sm + 2 }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.xs + 2,
        }}
      >
        <Icon icon={Sparkles} size={15} color="#c4b5fd" />
        <AppText variant="bodyStrong">Bono de bienvenida</AppText>
      </View>
      <AppText variant="caption" tone="muted">
        Una sola vez. Al llegar al gasto mínimo lo cobras con un toque. Solo
        sirve para jugar (no se retira).
      </AppText>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <StatTile
          label="Bono"
          value={formatSoles(welcome.bonusCents)}
          color="#ddd6fe"
        />
        <StatTile
          label="Gasto mínimo"
          value={formatSoles(welcome.minSpendCents)}
        />
      </View>
      {welcome.granted ? (
        <NoticeBanner
          tone="green"
          text={`Ya lo cobraste${
            welcome.grantedAt ? ` · ${formatDate(welcome.grantedAt)}` : ''
          }.${
            welcome.bonusBalanceCents > 0
              ? ` Te quedan ${formatSoles(
                  welcome.bonusBalanceCents,
                )} de bono para jugar.`
              : ' Ya lo usaste comprando casillas.'
          }`}
        />
      ) : welcome.claimable ? (
        <>
          <NoticeBanner text="¡Ya alcanzaste el mínimo! Cobra tu bono ahora." />
          <Button
            variant="success"
            icon={Sparkles}
            loading={claim.isPending}
            title={`Cobrar ${formatSoles(welcome.bonusCents)}`}
            onPress={() => claim.mutate()}
          />
        </>
      ) : (
        <View style={{ gap: space.xs + 2 }}>
          <View
            style={{ flexDirection: 'row', justifyContent: 'space-between' }}
          >
            <AppText variant="caption" tone="muted">
              Llevas {formatSoles(welcome.spentCents)} /{' '}
              {formatSoles(welcome.minSpendCents)}
            </AppText>
            <AppText variant="caption" color="#ddd6fe">
              Faltan {formatSoles(welcome.remainingSpendCents)}
            </AppText>
          </View>
          <ProgressBar
            value={
              welcome.minSpendCents <= 0
                ? 100
                : (welcome.spentCents / welcome.minSpendCents) * 100
            }
            color={['#8b5cf6', '#e879f9']}
          />
        </View>
      )}
    </Surface>
  );
}

/** Racha de asistencia semanal: gasta el mínimo diario y cobra al cerrar la semana. */
export function AttendanceCard({ bonus }: { bonus: BonusStatus }) {
  const theme = useTheme();
  const claim = useClaimAttendance();
  const minDays = bonus.minDays ?? 4;
  const fixed = bonus.bonusCents ?? 1000;
  return (
    <Surface tint={theme.blue} style={{ gap: space.sm + 2 }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.xs + 2,
        }}
      >
        <Icon icon={CalendarCheck} size={15} color="#fff" />
        <AppText variant="bodyStrong">Racha de asistencia</AppText>
      </View>
      <AppText variant="body" tone="muted">
        {bonus.days}/{minDays} {bonus.days === 1 ? 'día' : 'días'} esta semana ·
        Hoy:{' '}
        {bonus.todayAttended
          ? 'completado'
          : `${formatSoles(bonus.todaySpentCents)} / ${formatSoles(
              bonus.minSpendCents,
            )}`}
      </AppText>
      <AppText variant="caption" tone="faint">
        Gasta {formatSoles(bonus.minSpendCents)} en casillas para marcar el día.
        Cumple {minDays} días y cobra {formatSoles(fixed)} al cerrar la semana.
      </AppText>
      {bonus.calendar?.length ? (
        <AttendanceCalendar days={bonus.calendar} />
      ) : null}
      <Button
        icon={Gift}
        loading={claim.isPending}
        disabled={!bonus.claimable && bonus.estimatedBonusCents <= 0}
        title={
          bonus.estimatedBonusCents > 0
            ? `Cobrar ${formatSignedSoles(bonus.estimatedBonusCents)}`
            : bonus.pendingWeekClose
            ? `Disponible al cerrar la semana (${formatSoles(fixed)})`
            : 'Sin bono disponible'
        }
        onPress={() => claim.mutate()}
      />
    </Surface>
  );
}
