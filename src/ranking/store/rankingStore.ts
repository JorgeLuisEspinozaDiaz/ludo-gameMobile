import { create } from 'zustand';
import { invalidateApi } from '@/shared/api/queryClient';
import { formatSoles } from '@/shared/lib/money';
import type { ScopedOn } from '@/shared/realtime/socketClient';
import type { RankingAlert, RankingEntry } from '@/shared/types/api';
import { toast } from '@/shared/ui/organisms/toastStore';
import type { League } from '../lib/leagues';

/** Ranking por puntos de ranking y ligas activas (socket `ranking:state` / `leagues:state`). */
interface RankingState {
  ranking: RankingEntry[];
  leagues: League[];
  /** Fanfarria de sala: entra el TOP 1 o hay nuevo rey. */
  rankingAlert: RankingAlert | null;
  clearAlert(): void;
  reset(): void;
}

const INITIAL = {
  ranking: [] as RankingEntry[],
  leagues: [] as League[],
  rankingAlert: null,
};

export const useRankingStore = create<RankingState>(set => ({
  ...INITIAL,
  clearAlert: () => set({ rankingAlert: null }),
  reset: () => set(INITIAL),
}));

export function bindRankingRealtime(on: ScopedOn) {
  on('ranking:state', (ranking: RankingEntry[]) =>
    useRankingStore.setState({ ranking }),
  );
  on('leagues:state', (leagues: League[]) =>
    useRankingStore.setState({ leagues }),
  );
  on('ranking:alert', (rankingAlert: RankingAlert) =>
    useRankingStore.setState({ rankingAlert }),
  );
  on(
    'league:request-resolved',
    ({ status, amountCents }: { status: string; amountCents: number }) => {
      void invalidateApi(['leagues', 'me']);
      if (status === 'APPROVED')
        toast.success(
          `¡Tu retiro de liga de ${formatSoles(amountCents)} fue aprobado!`,
        );
      else
        toast.info(
          'Tu solicitud de retiro de liga fue rechazada. Revisa el detalle en Premios.',
        );
    },
  );
}
