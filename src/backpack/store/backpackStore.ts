import { create } from 'zustand';
import { invalidateApi } from '@/shared/api/queryClient';
import { formatSoles } from '@/shared/lib/money';
import type { ScopedOn } from '@/shared/realtime/socketClient';
import type { Backpack } from '@/shared/types/api';
import { toast } from '@/shared/ui/organisms/toastStore';

/** La Mochila del jugador: llega completa por socket (`backpack:state`) tras cada movimiento. */
interface BackpackState {
  backpack: Backpack | null;
  reset(): void;
}

export const useBackpackStore = create<BackpackState>(set => ({
  backpack: null,
  reset: () => set({ backpack: null }),
}));

export function bindBackpackRealtime(on: ScopedOn) {
  on('backpack:state', (backpack: Backpack) => {
    useBackpackStore.setState({ backpack });
    // Bonos, ligas y retiros dependen del saldo y los puntos: se refrescan.
    void invalidateApi(['bonuses']);
    void invalidateApi(['leagues', 'me']);
  });
  on(
    'withdrawal:resolved',
    (ev: { status: string; amountCents: number; note: string | null }) => {
      void invalidateApi(['withdrawals']);
      const amount = formatSoles(ev.amountCents);
      if (ev.status === 'APPROVED')
        toast.success(
          `¡El organizador te pagó ${amount} de tu Mochila!`,
          10_000,
        );
      else
        toast.info(
          `Tu cobro de ${amount} fue rechazado${ev.note ? `: ${ev.note}` : ''}`,
          10_000,
        );
    },
  );
}
