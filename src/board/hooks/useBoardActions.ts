import { useState } from 'react';
import { useApiMutation } from '@/shared/api/useApi';
import { optionLabel } from '@/shared/lib/ludo';
import type { LudoColor } from '@/shared/types/api';
import { toast } from '@/shared/ui';
import { useBoardStore } from '../store/boardStore';

/**
 * Acciones del jugador sobre la ronda (mismas que la web):
 *  - comprar / cerrar fila / cerrar todo → socket `round:purchase` (ack)
 *  - liberar → POST /rounds/:id/my-purchases/reduce
 *  - regalar → POST /rounds/purchases/:id/gift
 */
export function useBoardActions() {
  const purchase = useBoardStore(s => s.purchase);
  const purchaseEverything = useBoardStore(s => s.purchaseEverything);
  const [busyColor, setBusyColor] = useState<LudoColor | null>(null);
  const [buyingAll, setBuyingAll] = useState(false);

  const reduce = useApiMutation<{
    roundId: string;
    color: LudoColor;
    quantity: number;
  }>({
    path: ({ roundId }) => `/rounds/${roundId}/my-purchases/reduce`,
    body: ({ color, quantity }) => ({ color, quantity }),
    successMessage: (_, v) => `Liberaste ${v.quantity} ${optionLabel(v.color)}`,
  });

  const gift = useApiMutation<{
    purchaseId: string;
    toUserId: string;
    quantity: number;
    color: LudoColor;
  }>({
    path: ({ purchaseId }) => `/rounds/purchases/${purchaseId}/gift`,
    body: ({ toUserId, quantity }) => ({ toUserId, quantity }),
    successMessage: (_, v) => `Regalaste ${v.quantity} ${optionLabel(v.color)}`,
  });

  return {
    busyColor,
    buyingAll,
    async buy(color: LudoColor, quantity: number | 'all') {
      const round = useBoardStore.getState().round;
      if (!round || round.status !== 'OPEN')
        return toast.info('Las compras no están abiertas ahora');
      const slot = round.colors.find(c => c.color === color);
      if (!slot || slot.remainingSlots < 1)
        return toast.error('No quedan casillas de ese color');
      setBusyColor(color);
      const res = await purchase(color, quantity);
      setBusyColor(null);
      if (res.ok)
        toast.success(`Compraste ${res.quantity ?? 1} ${optionLabel(color)}`);
    },
    async buyEverything(unit: string) {
      setBuyingAll(true);
      const res = await purchaseEverything();
      setBuyingAll(false);
      if (res.bought > 0)
        toast.success(
          `Cerraste todo: ${res.bought} casilla(s) en ${res.colors} ${unit}`,
        );
    },
    release(color: LudoColor, quantity: number) {
      const round = useBoardStore.getState().round;
      if (!round) return;
      setBusyColor(color);
      reduce.mutate(
        { roundId: round.id, color, quantity },
        { onSettled: () => setBusyColor(null) },
      );
    },
    gift,
  };
}
