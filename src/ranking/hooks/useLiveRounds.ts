import { useMemo } from 'react';
import { useLiveRoomStore } from '@/live-room/store/liveRoomStore';
import { useApiQuery } from '@/shared/api/useApi';
import type { RoundHistoryItem } from '@/shared/types/api';

/**
 * Rondas ganadas de la transmisión actual (mismo endpoint que la web móvil):
 * GET /rounds/history?limit=300&afterLive=1. El socket invalida la query al terminar cada ronda.
 */
export function useLiveRounds(enabled = true) {
  const isLive = useLiveRoomStore(s => s.live.isLive);
  const query = useApiQuery<RoundHistoryItem[]>(
    ['rounds', 'live', isLive],
    '/rounds/history?limit=300&afterLive=1',
    { enabled },
  );
  const rounds = useMemo(
    () =>
      (query.data ?? [])
        .filter(r => r.winnerColor)
        .sort(
          (a, b) =>
            new Date(b.finishedAt ?? b.openedAt).getTime() -
            new Date(a.finishedAt ?? a.openedAt).getTime(),
        ),
    [query.data],
  );
  // Transmisiones viejas numeraban desde 0; en la interfaz siempre desde 1.
  const numberOffset = rounds.some(r => r.number === 0) ? 1 : 0;
  return { ...query, rounds, numberOffset };
}
