/**
 * Paleta de la sala (regla 60/30/10 que elige el organizador), mismo cálculo que
 * frontend/src/lib/theme.ts → paletteVars(). La web la aplica como variables CSS; aquí sale un
 * objeto de colores que usan todos los componentes.
 */
export interface Palette {
  dominant: string;
  secondary: string;
  accent: string;
}

export interface Theme {
  night: string;
  deep: string;
  surface: string;
  line: string;
  blue: string;
  neon: string;
  neonLight: string;
  neonCyan: string;
  gold: string;
  goldLight: string;
  goldDeep: string;
  onAccent: string;
  onPrimary: string;
  text: string;
  muted: string;
  faint: string;
  green: string;
  red: string;
  orange: string;
  violet: string;
}

export const DEFAULT_PALETTE: Palette = {
  dominant: '#0b132b',
  secondary: '#2f6bff',
  accent: '#f5b70a',
};

/** Colores por defecto (index.css de la web). */
export const DEFAULT_THEME: Theme = {
  night: '#0b132b',
  deep: '#0f1a38',
  surface: '#1c2541',
  line: '#2b3a67',
  blue: '#2f6bff',
  neon: '#3d8bff',
  neonLight: '#7cc4ff',
  neonCyan: '#4fe0ff',
  gold: '#f5b70a',
  goldLight: '#ffd95a',
  goldDeep: '#b37a00',
  onAccent: '#2a1800',
  onPrimary: '#ffffff',
  text: '#e6ecff',
  muted: '#94a3b8',
  faint: '#64748b',
  green: '#10d48e',
  red: '#ff3d6e',
  orange: '#ff8a3d',
  violet: '#a78bfa',
};

const HEX = /^#[0-9a-f]{6}$/i;

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHex([r, g, b]: number[]) {
  return `#${[r, g, b]
    .map(c =>
      Math.round(Math.max(0, Math.min(255, c ?? 0)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

export function mix(a: string, b: string, t: number) {
  const x = rgb(a);
  const y = rgb(b);
  return toHex(x.map((c, i) => c + (y[i]! - c) * t));
}

export function luminance(color: string) {
  const [r, g, b] = rgb(color).map(c => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

export function normalizePalette(value: unknown): Palette | null {
  if (!value || typeof value !== 'object') return null;
  const p = value as Partial<Palette>;
  if (
    !p.dominant ||
    !p.secondary ||
    !p.accent ||
    ![p.dominant, p.secondary, p.accent].every(v => HEX.test(v))
  )
    return null;
  return {
    dominant: p.dominant.toLowerCase(),
    secondary: p.secondary.toLowerCase(),
    accent: p.accent.toLowerCase(),
  };
}

export function themeFromPalette(value: unknown): Theme {
  const palette = normalizePalette(value);
  if (!palette) return DEFAULT_THEME;
  const { dominant, secondary, accent } = palette;
  const white = '#ffffff';
  const black = '#000000';
  return {
    ...DEFAULT_THEME,
    night: dominant,
    deep: mix(mix(dominant, secondary, 0.05), white, 0.02),
    surface: mix(mix(dominant, secondary, 0.16), white, 0.05),
    line: mix(mix(dominant, secondary, 0.32), white, 0.08),
    blue: secondary,
    neon: mix(secondary, white, 0.12),
    neonLight: mix(secondary, white, 0.5),
    neonCyan: mix(secondary, white, 0.3),
    gold: accent,
    goldLight: mix(accent, white, 0.35),
    goldDeep: mix(accent, black, 0.32),
    onAccent: luminance(accent) > 0.4 ? mix(accent, black, 0.85) : white,
    onPrimary: luminance(secondary) > 0.5 ? mix(dominant, black, 0.3) : white,
    text: mix('#eef2ff', secondary, 0.04),
  };
}

/** Saldo de la Mochila: negativo rojo, cero blanco, positivo verde (misma regla que la web). */
export const balanceColor = (theme: Theme, cents: number) =>
  cents < 0 ? theme.red : cents > 0 ? theme.green : '#ffffff';

/** Texto legible (negro o blanco) sobre un color. */
export function inkOn(color: string) {
  return luminance(color) > 0.4 ? '#1a1206' : '#ffffff';
}
