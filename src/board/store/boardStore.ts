import { Vibration } from 'react-native';
import { create } from 'zustand';
import { invalidateApi } from '@/shared/api/queryClient';
import { emitAck, type ScopedOn } from '@/shared/realtime/socketClient';
import { formatSoles } from '@/shared/lib/money';
import { colorPhrase } from '@/shared/lib/ludo';
import type {
  LudoColor,
  RoundFinishedEvent,
  RoundState,
} from '@/shared/types/api';
import { toast } from '@/shared/ui/organisms/toastStore';
import type { SyncedDraw } from '../lib/bingo';

/**
 * Ronda en curso (tablero de casillas): llega por socket (`round:state`) y se compra por
 * socket (`round:purchase` con ack), exactamente como la web.
 */
interface BoardState {
  round: RoundState | null;
  lastFinished: RoundFinishedEvent | null;
  /** Cambió el historial visible a jugadores (se recargan las rondas). */
  roundsHistoryAt: string | null;
  purchase(
    color: LudoColor,
    quantity: number | 'all',
  ): Promise<{ ok: boolean; quantity?: number }>;
  purchaseEverything(): Promise<{ bought: number; colors: number }>;
  reset(): void;
}

const INITIAL = { round: null, lastFinished: null, roundsHistoryAt: null };

export const useBoardStore = create<BoardState>((set, get) => ({
  ...INITIAL,

  async purchase(color, quantity) {
    const round = get().round;
    if (!round) return { ok: false };
    const payload =
      quantity === 'all'
        ? { roundId: round.id, color, all: true }
        : { roundId: round.id, color, quantity };
    const res = await emitAck<{ quantity: number; welcomeBonusCents?: number }>(
      'round:purchase',
      payload,
    );
    if (!res.ok) {
      toast.error(res.error);
      return { ok: false };
    }
    Vibration.vibrate(15);
    if (res.data.welcomeBonusCents) {
      toast.info(
        `¡Ya puedes cobrar tu bono de bienvenida: ${formatSoles(
          res.data.welcomeBonusCents,
        )}! Ábrelo en Mochila → Bonos`,
      );
    }
    return { ok: true, quantity: res.data.quantity };
  },

  async purchaseEverything() {
    let bought = 0;
    let colors = 0;
    // Se relee la ronda en cada vuelta: otro jugador pudo llevarse casillas mientras tanto.
    for (const color of (get().round?.colors ?? []).map(c => c.color)) {
      const slot = get().round?.colors.find(c => c.color === color);
      if (!slot || slot.remainingSlots < 1 || get().round?.status !== 'OPEN')
        continue;
      const res = await get().purchase(color, 'all');
      if (!res.ok) break;
      bought += res.quantity ?? 0;
      colors += 1;
    }
    if (bought > 0) await emitAck('round:closed-all', {});
    return { bought, colors };
  },

  reset: () => set(INITIAL),
}));

/** Eventos de la ronda (los registra la conexión en tiempo real de la app). */
export function bindBoardRealtime(on: ScopedOn, me: () => string | undefined) {
  // Bingo: hora local de llegada para sincronizar el sorteo con `serverNow`.
  on('round:state', (round: RoundState | null) =>
    useBoardStore.setState({
      round: round?.draw
        ? {
            ...round,
            draw: { ...round.draw, receivedAt: Date.now() } as SyncedDraw,
          }
        : round,
    }),
  );
  on('round:finished', (event: RoundFinishedEvent) => {
    useBoardStore.setState({ lastFinished: event });
    // Historial de rondas y retos se recalculan al declarar el ganador.
    void invalidateApi(['rounds']);
    setTimeout(() => void invalidateApi(['challenges']), 400);
    if (event.winners.some(w => w.userId === me() && w.prizeCents > 0))
      Vibration.vibrate([0, 60, 80, 60]);
  });
  on('round:reverted', ({ number }: { number: number }) => {
    useBoardStore.setState({ lastFinished: null });
    void invalidateApi(['rounds']);
    toast.info(`El organizador corrigió el resultado de la ronda #${number}`);
  });
  on('rounds:player-history-hidden', (ev: { at: string }) => {
    useBoardStore.setState({ roundsHistoryAt: ev.at });
    void invalidateApi(['rounds']);
    toast.info('El organizador actualizó el historial de rondas');
  });
  on('round:closed-all', (ev: { displayName: string }) =>
    toast.success(`🔒 ${ev.displayName} cerró todo · listos para jugar`, 8000),
  );
  on(
    'gift:received',
    (ev: { fromDisplayName: string; quantity: number; color: string }) => {
      if (ev.quantity)
        toast.success(
          `🎁 ${ev.fromDisplayName} te regaló ${ev.quantity} ${colorPhrase(
            ev.color as LudoColor,
            ev.quantity,
          )}`,
          8000,
        );
    },
  );
}
