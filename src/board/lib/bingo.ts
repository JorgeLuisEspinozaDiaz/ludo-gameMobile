import { useEffect, useState } from 'react';
import type { BingoDraw } from '@/shared/types/api';

/** Port de frontend/src/components/bingo/bingoTimeline.ts: mismo reloj que la web. */
export const travelMs = (drawMs: number) => Math.max(700, drawMs * 0.55);

/** El store anota la hora local en que llegó el sorteo para sincronizar con `serverNow`. */
export type SyncedDraw = BingoDraw & { receivedAt?: number };

export interface BingoProgress {
  revealed: number;
  counts: Map<number, number>;
  last: number | null;
  leaders: number[];
  tiebreak: boolean;
  done: boolean;
}

export function progressAt(draw: BingoDraw, elapsed: number): BingoProgress {
  const travel = travelMs(draw.drawMs);
  let revealed = 0;
  for (let i = 0; i < draw.draws.length; i++)
    if (i * draw.drawMs + travel <= elapsed) revealed = i + 1;
  const counts = new Map<number, number>();
  for (const n of draw.draws.slice(0, revealed))
    counts.set(n, (counts.get(n) ?? 0) + 1);
  const max = Math.max(0, ...counts.values());
  const leaders = max
    ? [...counts.entries()].filter(([, c]) => c === max).map(([n]) => n)
    : [];
  return {
    revealed,
    counts,
    last: revealed ? draw.draws[revealed - 1]! : null,
    leaders,
    tiebreak: revealed > draw.regular,
    done: revealed >= draw.draws.length && elapsed >= endOf(draw),
  };
}

const endOf = (draw: BingoDraw) =>
  (draw.draws.length - 1) * draw.drawMs + travelMs(draw.drawMs) + 400;

/** ms del sorteo según el reloj del servidor (corrige la hora del celular). */
const elapsedAt = (draw: SyncedDraw, now: number) => {
  const offset = Date.parse(draw.serverNow) - (draw.receivedAt ?? now);
  return now + offset - Date.parse(draw.startedAt);
};

/** Progreso del sorteo, ~8 veces por segundo mientras corre (al terminar deja de avanzar). */
export function useBingoProgress(
  draw: SyncedDraw | null | undefined,
): BingoProgress | null {
  const [now, setNow] = useState(() => Date.now());
  // Hora local en que termina el sorteo (sin leer el reloj durante el render).
  const endsAtLocal =
    draw?.receivedAt != null
      ? draw.receivedAt -
        (Date.parse(draw.serverNow) - Date.parse(draw.startedAt)) +
        endOf(draw)
      : null;
  useEffect(() => {
    if (!draw) return;
    const t = setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (endsAtLocal != null && n > endsAtLocal + 500) clearInterval(t);
    }, 120);
    return () => clearInterval(t);
  }, [draw, endsAtLocal]);
  if (!draw) return null;
  return progressAt(draw, elapsedAt(draw, now));
}
