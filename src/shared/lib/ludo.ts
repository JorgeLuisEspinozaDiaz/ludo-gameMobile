import type { LudoColor, RoundStatus } from '@/shared/types/api';

/** Port de frontend/src/lib/ludo.ts sin CSS: mismos colores, etiquetas y paleta del Bingo. */
export const LUDO_COLORS: LudoColor[] = [
  'RED',
  'GREEN',
  'YELLOW',
  'ORANGE',
  'PURPLE',
  'BLUE',
];

export type OptionMeta = {
  label: string;
  plural: string;
  gem: string;
  hex: string;
  light: string;
  dark: string;
  ink: string;
};

/** Paleta de las bolillas del Bingo (1 al 20): tonos vivos y distintos entre vecinos. */
export const BINGO_PALETTE = [
  '#EF3E5C',
  '#22C27A',
  '#F5A623',
  '#3D8BFF',
  '#A855F7',
  '#00B8C9',
  '#FF6B3D',
  '#E94BD0',
  '#7CB342',
  '#E6B800',
  '#5C6BFF',
  '#FF7A93',
  '#14B8A6',
  '#F97316',
  '#8B5CF6',
  '#0EA5E9',
  '#DC2626',
  '#65A30D',
  '#D946EF',
  '#0891B2',
];

/** ¿La opción es un número del Bingo ("1"…"20")? */
export const isBingoNumber = (key: string | null | undefined) =>
  !!key && /^\d+$/.test(key);

function numberMeta(key: string): OptionMeta {
  const n = Number(key);
  const hex = BINGO_PALETTE[(n - 1) % BINGO_PALETTE.length] ?? '#64748B';
  return {
    label: String(n),
    plural: `del ${n}`,
    gem: `Bolilla ${n}`,
    hex,
    light: hex,
    dark: hex,
    ink: '#ffffff',
  };
}

const BASE_META: Record<LudoColor, OptionMeta> = {
  RED: {
    label: 'Rojo',
    plural: 'rojos',
    gem: 'Rubí',
    hex: '#E11D48',
    light: '#FF7A9A',
    dark: '#7F0B2A',
    ink: '#ffffff',
  },
  GREEN: {
    label: 'Verde',
    plural: 'verdes',
    gem: 'Esmeralda',
    hex: '#059669',
    light: '#4BE3A9',
    dark: '#03462F',
    ink: '#ffffff',
  },
  YELLOW: {
    label: 'Amarillo',
    plural: 'amarillos',
    gem: 'Oro solar',
    hex: '#F5B70A',
    light: '#FFE58A',
    dark: '#9A6500',
    ink: '#2a1800',
  },
  ORANGE: {
    label: 'Naranja',
    plural: 'naranjas',
    gem: 'Ámbar',
    hex: '#F97316',
    light: '#FFB36B',
    dark: '#8A3207',
    ink: '#ffffff',
  },
  PURPLE: {
    label: 'Morado',
    plural: 'morados',
    gem: 'Amatista',
    hex: '#9333EA',
    light: '#CF9BFF',
    dark: '#4A137A',
    ink: '#ffffff',
  },
  BLUE: {
    label: 'Celeste',
    plural: 'celestes',
    gem: 'Aguamarina',
    hex: '#0EA5E9',
    light: '#7DD3FC',
    dark: '#0369A1',
    ink: '#083344',
  },
};

const FALLBACK: OptionMeta = {
  label: '?',
  plural: '?',
  gem: '?',
  hex: '#64748B',
  light: '#94A3B8',
  dark: '#334155',
  ink: '#ffffff',
};

/** Colores del Ludo y, para cualquier número ("4"), la bolilla del Bingo. */
export function metaOf(color: string): OptionMeta {
  if (color in BASE_META) return BASE_META[color as LudoColor];
  if (isBingoNumber(color)) return numberMeta(color);
  return FALLBACK;
}

/** "rojo" / "rojos" para avisos. */
export function colorPhrase(color: LudoColor, quantity: number) {
  const m = metaOf(color);
  return quantity === 1 ? m.label.toLowerCase() : m.plural;
}

/** "Rojo" o "del 7" (Bingo). */
export const optionLabel = (color: string) =>
  isBingoNumber(color) ? `del ${color}` : metaOf(color).label;

/** #RRGGBB + alfa → #RRGGBBAA (para fondos translúcidos). */
export const tint = (hex: string, alpha = 0.18) =>
  `${hex}${Math.round(alpha * 255)
    .toString(16)
    .padStart(2, '0')}`;

export const ROUND_STATUS_LABEL: Record<RoundStatus, string> = {
  OPEN: 'Compras abiertas',
  CLOSED: 'Compras cerradas',
  FINISHED: 'Finalizada',
};
