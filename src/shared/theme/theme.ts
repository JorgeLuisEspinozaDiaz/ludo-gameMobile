import { create } from 'zustand';
import { DEFAULT_THEME, themeFromPalette, type Theme } from './palette';

export type { Theme } from './palette';
export { balanceColor, inkOn, mix } from './palette';

/**
 * Tema activo: la paleta 60/30/10 de la sala (GET /tenant/public → palette), mismo cálculo
 * que la web. Lo actualiza el módulo de sesión al cargar la sala o al recibir `tenant:branding`.
 */
interface ThemeState {
  theme: Theme;
  applyPalette(palette: unknown): void;
}

export const useThemeStore = create<ThemeState>(set => ({
  theme: DEFAULT_THEME,
  applyPalette: palette => set({ theme: themeFromPalette(palette) }),
}));

export const useTheme = () => useThemeStore(s => s.theme);

/** Escala de espacios (múltiplos de 4). */
export const space = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
} as const;

/** Radios de borde. */
export const radius = { sm: 8, md: 12, lg: 16, xl: 22, pill: 999 } as const;

/** Escala tipográfica (tamaño + peso) usada por el átomo AppText. */
export const typography = {
  display: { fontSize: 34, fontWeight: '900' },
  title: { fontSize: 22, fontWeight: '900' },
  subtitle: { fontSize: 17, fontWeight: '800' },
  body: { fontSize: 14, fontWeight: '500' },
  bodyStrong: { fontSize: 14, fontWeight: '800' },
  caption: { fontSize: 12, fontWeight: '500' },
  label: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  micro: { fontSize: 9, fontWeight: '800' },
} as const;

export type TypographyVariant = keyof typeof typography;
