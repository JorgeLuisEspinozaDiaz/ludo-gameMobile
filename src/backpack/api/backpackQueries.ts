import { useApiMutation, useApiQuery } from '@/shared/api/useApi';
import { formatSignedSoles, formatSoles } from '@/shared/lib/money';
import type { WithdrawalRequest } from '@/shared/types/api';
import { useAccess } from '@/auth';

/** Mismos endpoints de la Mochila que la web (UserBackpack, WithdrawButton, ReferralsPanel). */

export type AttendanceDay = {
  date: string;
  label: string;
  attended: boolean;
  isToday: boolean;
};

export interface BonusStatus {
  enabled: boolean;
  days: number;
  minDays?: number;
  minSpendCents: number;
  bonusCents?: number;
  todaySpentCents: number;
  todayAttended: boolean;
  estimatedBonusCents: number;
  claimed: boolean;
  claimable?: boolean;
  pendingWeekClose?: boolean;
  calendar?: AttendanceDay[];
  referralCode: string | null;
  referralEnabled?: boolean;
  referralPercent?: number;
  welcome?: {
    enabled: boolean;
    bonusCents: number;
    minSpendCents: number;
    spentCents: number;
    remainingSpendCents: number;
    claimable: boolean;
    granted: boolean;
    grantedAt: string | null;
    bonusBalanceCents: number;
  };
}

export interface ReferralsData {
  referredCount: number;
  pendingCents: number;
  claimedCents: number;
  totalCommissionCents: number;
  claims: {
    id: string;
    amountCents: number;
    createdAt: string;
    note: string | null;
  }[];
  referred: { id: string; displayName: string; createdAt: string }[];
}

/** Bonos y referidos solo existen con el módulo "bonuses" del plan. */
export function useBonuses() {
  const enabled = useAccess().hasModule('bonuses');
  return useApiQuery<BonusStatus>(['bonuses', 'me'], '/bonuses/me', {
    enabled,
  });
}

export function useReferrals() {
  const enabled = useAccess().hasModule('bonuses');
  return useApiQuery<ReferralsData>(
    ['bonuses', 'referrals'],
    '/bonuses/referrals',
    { enabled },
  );
}

export function useWithdrawals() {
  return useApiQuery<WithdrawalRequest[]>(['withdrawals'], '/withdrawals/me');
}

export const useRequestWithdrawal = () =>
  useApiMutation<{ amountCents: number }, WithdrawalRequest>({
    path: '/withdrawals/me',
    invalidate: [['withdrawals']],
    successMessage: 'Solicitud enviada: el organizador ya fue avisado',
  });

export const useClaimWelcome = () =>
  useApiMutation<void, { bonusCents: number }>({
    path: '/bonuses/welcome/claim',
    invalidate: [['bonuses']],
    successMessage: res =>
      `Bono de bienvenida cobrado: ${formatSoles(res.bonusCents)} para jugar`,
  });

export const useClaimAttendance = () =>
  useApiMutation<void>({
    path: '/bonuses/attendance/claim',
    invalidate: [['bonuses']],
    successMessage: 'Bono de asistencia cobrado',
  });

export const useClaimReferrals = () =>
  useApiMutation<void, { claimedCents: number; pendingCents: number }>({
    path: '/bonuses/referrals/claim',
    invalidate: [['bonuses']],
    successMessage: res =>
      `Comisión cobrada: ${formatSignedSoles(
        res.claimedCents,
      )} ya está en tu saldo`,
  });
