import { create } from 'zustand';
import type { ScopedOn } from '@/shared/realtime/socketClient';
import type { Reward } from '@/shared/types/api';

/** Catálogo de canjes publicado por el organizador (socket `rewards:state`). */
interface RewardsState {
  rewards: Reward[];
  reset(): void;
}

export const useRewardsStore = create<RewardsState>(set => ({
  rewards: [],
  reset: () => set({ rewards: [] }),
}));

export function bindRewardsRealtime(on: ScopedOn) {
  on('rewards:state', (rewards: Reward[]) =>
    useRewardsStore.setState({ rewards }),
  );
}
