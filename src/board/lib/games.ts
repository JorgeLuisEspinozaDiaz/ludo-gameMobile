// Copia de frontend/src/lib/games.ts.
/**
 * Juegos de la plataforma (mismo catálogo que el backend). La consola habilita cuáles puede usar
 * cada sala y el admin elige el activo; `ready: false` = aún en desarrollo (no se puede activar).
 */
export const GAMES = {
  ludo: {
    name: 'Ludo',
    emoji: '🎲',
    ready: true,
    description: 'Tablero de colores: casillas por color y ganador por ronda',
  },
  bingo: {
    name: 'Bingo',
    emoji: '🎱',
    ready: true,
    description: 'Números del 1 al N: gana el que más sale del ánfora',
  },
} as const;

export type GameKey = keyof typeof GAMES;
export const GAME_KEYS = Object.keys(GAMES) as GameKey[];

export const gameOf = (key: string | null | undefined): GameKey =>
  key && key in GAMES ? (key as GameKey) : 'ludo';
