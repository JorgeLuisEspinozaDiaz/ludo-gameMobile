import { create } from 'zustand';
import { invalidateApi } from '@/shared/api/queryClient';
import type { ScopedOn } from '@/shared/realtime/socketClient';
import { toast } from '@/shared/ui/organisms/toastStore';
import type { ChallengeWonEvent } from '../types';

/** Retos de la mesa: los datos van por React Query; aquí solo el anuncio de ganadores. */
interface ChallengesState {
  challengeWon: ChallengeWonEvent | null;
  clearWon(): void;
  reset(): void;
}

export const useChallengesStore = create<ChallengesState>(set => ({
  challengeWon: null,
  clearWon: () => set({ challengeWon: null }),
  reset: () => set({ challengeWon: null }),
}));

export function bindChallengesRealtime(on: ScopedOn) {
  on('challenges:changed', () => void invalidateApi(['challenges']));
  on(
    'challenge:started',
    (ev: {
      name: string;
      prize: string;
      prizeCount: number;
      targetPoints: number;
    }) => {
      void invalidateApi(['challenges']);
      const who =
        ev.prizeCount > 1 ? `los ${ev.prizeCount} primeros` : 'el primero';
      toast.info(
        `¡Nuevo reto! ${ev.name}: ${who} en llegar a ${ev.targetPoints} puntos se llevan ${ev.prize}`,
      );
    },
  );
  on('challenge:won', (challengeWon: ChallengeWonEvent) => {
    useChallengesStore.setState({ challengeWon });
    void invalidateApi(['challenges']);
  });
}
