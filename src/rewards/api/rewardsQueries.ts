import { useAccess } from '@/auth';
import type { League } from '@/ranking';
import { useApiMutation, useApiQuery } from '@/shared/api/useApi';
import { formatSoles } from '@/shared/lib/money';
import type { Reward } from '@/shared/types/api';

/** Mismos endpoints de premios que la web (RewardsCatalog, LeaguePrizeCard). */

export interface LeagueRequest {
  id: string;
  leagueName: string;
  points: number;
  amountCents: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  note: string | null;
  createdAt: string;
}

export interface MyLeague {
  rankingPoints: number;
  availablePoints: number;
  position: number | null;
  league: League | null;
  nextLeague: League | null;
  toNextLeague: number;
  prize: { usablePoints: number; amountCents: number; percent: number } | null;
  pending: LeagueRequest | null;
  history: LeagueRequest[];
}

export const useRedeemReward = () =>
  useApiMutation<Reward>({
    path: r => `/rewards/${r.id}/redeem`,
    body: () => undefined,
    successMessage: (_, r) =>
      r.type === 'BALANCE'
        ? `¡Listo! +${formatSoles(r.valueCents)} en tu mochila`
        : `¡Canjeado! El organizador te entregará: ${r.title}`,
  });

export function useMyLeague() {
  const enabled = useAccess().hasModule('leagues');
  return useApiQuery<MyLeague>(['leagues', 'me'], '/leagues/me', { enabled });
}

export const useLeagueRequest = () =>
  useApiMutation<{ points: number; amountCents: number }>({
    path: '/leagues/me/requests',
    body: ({ points }) => ({ points }),
    invalidate: [['leagues', 'me']],
    successMessage: (_, v) =>
      `Solicitud enviada: ${formatSoles(
        v.amountCents,
      )}. El organizador la revisará.`,
  });

/** Premio proporcional al puntaje: (puntos / objetivo) × premio, redondeo hacia abajo como el backend. */
export const leagueAmountFor = (league: League, points: number) =>
  league.targetPoints > 0
    ? Math.floor(
        (Math.min(points, league.targetPoints) * league.prizeCents) /
          league.targetPoints,
      )
    : 0;
