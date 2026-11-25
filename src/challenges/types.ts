// Copia de frontend/src/lib/challenges.ts (solo tipos y utilidades del jugador).
/** Respuesta de la API /challenges (ver backend/src/game/challenges.service.ts). */
export interface ChallengeBase {
  id: string;
  /** Juego al que pertenece (ludo | bingo); null = todos. */
  game?: string | null;
  ownerId: string | null;
  name: string;
  prize: string;
  /** Cuántos premios hay (los N primeros en llegar se llevan uno cada uno). */
  prizeCount: number;
  imageUrl: string | null;
  targetPoints: number;
  includeExisting: boolean;
  status: 'ACTIVE' | 'FINISHED' | 'CANCELED';
  startedAt: string;
  endsAt: string | null;
  finishedAt: string | null;
  finishReason: 'TARGET' | 'DEADLINE' | 'MANUAL' | 'NO_WINNER' | null;
  rounds: number | null;
  /** Todos los premios entregados. */
  deliveredAt: string | null;
}

export interface Standing {
  userId: string;
  displayName: string;
  points: number;
  /** Ya ganó uno de los premios de este reto. */
  won?: boolean;
}

export interface ChallengeWinner {
  userId: string;
  displayName: string;
  position: number;
  points: number;
  wonAt: string;
  deliveredAt: string | null;
  deliveredByName: string | null;
}

export interface RoomChallenge extends ChallengeBase {
  top: Standing[];
  participants: number;
  winners: ChallengeWinner[];
  remaining: number;
  me: { points: number; rank: number | null; won: boolean } | null;
  near: (Standing & { missing: number }) | null;
}

export interface RoomChallenges {
  active: RoomChallenge[];
  recent: (ChallengeBase & { winners: ChallengeWinner[] })[];
}

export interface AdminChallenge extends ChallengeBase {
  ownerName: string | null;
  createdByName: string | null;
  winners: ChallengeWinner[];
  remaining: number;
  standings: Standing[];
  participants: number;
  roundsSoFar: number | null;
}

/** Evento `challenge:won`: ganadores nuevos de un reto (vacío si terminó sin ganador). */
export interface ChallengeWonEvent {
  id: string;
  name: string;
  prize: string;
  imageUrl: string | null;
  reason: ChallengeBase['finishReason'];
  prizeCount: number;
  remaining: number;
  finished: boolean;
  targetPoints: number;
  winners: {
    userId: string;
    displayName: string;
    points: number;
    position: number;
  }[];
}

/** "4 × Arrocera" / "Arrocera" (el premio tal cual lo escribió el organizador). */
export const prizeLabel = (c: { prize: string; prizeCount: number }) =>
  c.prizeCount > 1 ? `${c.prizeCount} × ${c.prize}` : c.prize;

export const pct = (points: number, target: number) =>
  Math.max(0, Math.min(100, Math.round((points / Math.max(1, target)) * 100)));
