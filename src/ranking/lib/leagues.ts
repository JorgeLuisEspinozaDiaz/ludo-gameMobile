// Copia de frontend/src/lib/leagues.ts (misma regla que el backend).
import type { RankingEntry } from '@/shared/types/api';

/** Liga activa tal como la envía el backend (socket `leagues:state` o GET /leagues). */
export interface League {
  id: string;
  name: string;
  /** Primer puesto del ranking que cubre (1 = primer lugar). */
  fromPosition: number;
  /** Último puesto que cubre (máx. 10). */
  toPosition: number;
  /** Puntos disponibles que equivalen al 100% del premio. */
  targetPoints: number;
  prizeCents: number;
  /** false = el organizador aún no habilita el cobro del premio. */
  redeemEnabled?: boolean;
  color: string;
  sortOrder: number;
}

/** Solo el top 10 del ranking tiene liga (misma regla que el backend). */
export const LEAGUE_POSITIONS = 10;

/** Liga que corresponde a un puesto del ranking (null fuera del top 10). */
export function classify(
  leagues: League[],
  position: number | null | undefined,
): League | null {
  if (!position || position > LEAGUE_POSITIONS) return null;
  return (
    leagues.find(l => position >= l.fromPosition && position <= l.toPosition) ??
    null
  );
}

/** Puesto de un jugador para las ligas: solo cuenta con al menos 1 punto de ranking. */
export function positionOf(
  ranking: RankingEntry[],
  userId: string | undefined,
) {
  const entry = userId ? ranking.find(r => r.userId === userId) : undefined;
  return entry && entry.rankingPoints > 0 ? entry.position : null;
}

/** Liga actual, la siguiente (la inmediatamente superior) y cuántos puntos faltan para alcanzarla. */
export function leagueProgress(
  leagues: League[],
  ranking: RankingEntry[],
  userId: string | undefined,
  rankingPoints: number,
) {
  const position = positionOf(ranking, userId);
  const league = classify(leagues, position);
  const sorted = [...leagues].sort((a, b) => a.fromPosition - b.fromPosition);
  const next = league
    ? [...sorted].reverse().find(l => l.toPosition < league.fromPosition) ??
      null
    : sorted.at(-1) ?? null;
  // Para entrar a esa liga hay que superar a quien hoy ocupa su último puesto.
  const rival = next
    ? ranking.find(r => r.position === next.toPosition && r.rankingPoints > 0)
    : undefined;
  const toNext = !next
    ? 0
    : rival && rival.userId !== userId
    ? Math.max(1, rival.rankingPoints - rankingPoints + 1)
    : rankingPoints > 0
    ? 0
    : 1;
  const progress = !next
    ? 1
    : rival
    ? Math.min(1, rankingPoints / (rival.rankingPoints + 1))
    : 0;
  return { position, league, next, toNext, progress };
}

/** Texto legible sobre el color de la liga (negro o blanco según su luminancia). */
export function inkFor(hex: string) {
  const n = Number.parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#1a1206' : '#ffffff';
}

export const rangeLabel = (l: Pick<League, 'fromPosition' | 'toPosition'>) =>
  l.fromPosition === l.toPosition
    ? `Puesto ${l.fromPosition}`
    : `Puestos ${l.fromPosition}–${l.toPosition}`;
