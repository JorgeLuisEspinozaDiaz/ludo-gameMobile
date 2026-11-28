import type { GiftTier } from './types';

/** Cómo se dibuja cada regalo (GiftIcon). El nombre y el precio vienen del servidor. */
export type GiftArt =
  | { kind: 'emoji'; emoji: string }
  | { kind: 'dice'; count: 1 | 2 }
  | { kind: 'rain' }
  | { kind: 'pawn'; color: string; shine: string; dark: string }
  | { kind: 'safe' }
  | { kind: 'board' };

interface GiftLook {
  art: GiftArt;
  /** Color del brillo y del aviso. */
  glow: string;
  /** Respaldo si el catálogo aún no cargó (invitados: ven los regalos de otros). */
  tier: GiftTier;
}

const LOOKS: Record<string, GiftLook> = {
  dado: { art: { kind: 'dice', count: 1 }, glow: '#e2e8f0', tier: 'small' },
  ficha: {
    art: { kind: 'pawn', color: '#ef4444', shine: '#fecaca', dark: '#991b1b' },
    glow: '#ef4444',
    tier: 'small',
  },
  trebol: {
    art: { kind: 'emoji', emoji: '🍀' },
    glow: '#22c55e',
    tier: 'small',
  },
  'doble-seis': {
    art: { kind: 'dice', count: 2 },
    glow: '#f87171',
    tier: 'small',
  },
  'casilla-segura': { art: { kind: 'safe' }, glow: '#facc15', tier: 'medium' },
  'ficha-dorada': {
    art: { kind: 'pawn', color: '#f5b70a', shine: '#fef3c7', dark: '#92400e' },
    glow: '#f5b70a',
    tier: 'medium',
  },
  pozo: {
    art: { kind: 'emoji', emoji: '💰' },
    glow: '#f59e0b',
    tier: 'medium',
  },
  corona: { art: { kind: 'emoji', emoji: '👑' }, glow: '#fbbf24', tier: 'big' },
  'lluvia-dados': { art: { kind: 'rain' }, glow: '#a855f7', tier: 'big' },
  'a-la-meta': {
    art: { kind: 'emoji', emoji: '🏁' },
    glow: '#38bdf8',
    tier: 'big',
  },
  trofeo: {
    art: { kind: 'emoji', emoji: '🏆' },
    glow: '#fbbf24',
    tier: 'epic',
  },
  'rey-ludo': { art: { kind: 'board' }, glow: '#f5b70a', tier: 'epic' },
};

const FALLBACK: GiftLook = {
  art: { kind: 'emoji', emoji: '🎁' },
  glow: '#f472b6',
  tier: 'small',
};

export const artOf = (giftId: string): GiftLook => LOOKS[giftId] ?? FALLBACK;

/** Animación a pantalla completa (big/epic) o aviso deslizante junto al chat. */
export const isBigGift = (giftId: string, tier?: GiftTier) => {
  const t = tier ?? artOf(giftId).tier;
  return t === 'big' || t === 'epic';
};
