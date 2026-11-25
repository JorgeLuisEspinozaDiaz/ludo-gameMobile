import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useAccess, useSessionStore } from '@/auth';
import { formatSoles } from '@/shared/lib/money';
import { PREF_KEYS, preferences } from '@/shared/storage/preferences';
import { space, useTheme } from '@/shared/theme/theme';
import { AppText, Dialog, ProgressBar, StatTile } from '@/shared/ui';
import { useBonuses, useClaimAttendance } from '../api/backpackQueries';
import { AttendanceCalendar } from './AttendanceCalendar';

/** Igual que AttendanceModal de la web: se muestra una vez al día (medianoche de Perú). */
export function AttendancePopup() {
  const theme = useTheme();
  const session = useSessionStore(s => s.session);
  const bonusesOn = useAccess().hasModule('bonuses');
  const { data: bonus } = useBonuses();
  const claim = useClaimAttendance();
  const [open, setOpen] = useState(false);
  const eligible = Boolean(
    session && session.role === 'USER' && bonusesOn && bonus?.enabled,
  );

  useEffect(() => {
    if (!eligible || !session) return;
    const today = new Date(Date.now() - 5 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    const key = PREF_KEYS.attendanceSeen(session.tenantId, session.userId);
    let alive = true;
    void preferences.get(key).then(seen => {
      if (!alive || seen === today) return;
      void preferences.set(key, today);
      setOpen(true);
    });
    return () => {
      alive = false;
    };
  }, [eligible, session]);

  if (!open || !bonus || !eligible) return null;
  const minDays = bonus.minDays ?? 4;
  const fixed = bonus.bonusCents ?? 1000;
  return (
    <Dialog
      visible
      onClose={() => setOpen(false)}
      title="Tu asistencia diaria"
      message={`Gasta ${formatSoles(
        bonus.minSpendCents,
      )} hoy para marcar el día. Cumple ${minDays} días y cobra ${formatSoles(
        fixed,
      )} al cerrar la semana.`}
      confirmLabel={
        bonus.estimatedBonusCents > 0
          ? `Cobrar ${formatSoles(bonus.estimatedBonusCents)}`
          : undefined
      }
      onConfirm={
        bonus.estimatedBonusCents > 0
          ? () => claim.mutate(undefined, { onSuccess: () => setOpen(false) })
          : undefined
      }
      loading={claim.isPending}
      cancelLabel="Cerrar"
    >
      {bonus.calendar?.length ? (
        <AttendanceCalendar days={bonus.calendar} />
      ) : null}
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <StatTile label="Días esta semana" value={`${bonus.days}/${minDays}`} />
        <StatTile
          label="Bono semanal"
          value={formatSoles(fixed)}
          color={theme.goldLight}
        />
      </View>
      <AppText variant="caption" tone="muted" align="center">
        {bonus.todayAttended
          ? '¡Asistencia de hoy marcada!'
          : `Gasto de hoy: ${formatSoles(
              bonus.todaySpentCents,
            )} / ${formatSoles(bonus.minSpendCents)}`}
      </AppText>
      {!bonus.todayAttended ? (
        <ProgressBar
          value={
            bonus.minSpendCents
              ? (bonus.todaySpentCents / bonus.minSpendCents) * 100
              : 100
          }
          color={[theme.gold, '#fde047']}
        />
      ) : null}
    </Dialog>
  );
}
