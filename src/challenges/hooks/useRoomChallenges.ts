import { useApiQuery } from '@/shared/api/useApi';
import type { RoomChallenges } from '../types';

/** Retos de la mesa (GET /challenges/room); el socket invalida la query cuando cambian. */
export function useRoomChallenges(enabled = true) {
  return useApiQuery<RoomChallenges>(
    ['challenges', 'room'],
    '/challenges/room',
    { enabled, staleTime: 10_000 },
  );
}
