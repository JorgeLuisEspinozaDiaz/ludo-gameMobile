/** Regalos del en vivo (backend: src/gifts/gifts.catalog.ts y gifts.service.ts). */
export type GiftTier = 'small' | 'medium' | 'big' | 'epic';

export interface Gift {
  id: string;
  name: string;
  coins: number;
  tier: GiftTier;
}

export interface CoinPack {
  coins: number;
  priceCents: number;
}

/** GET /gifts */
export interface GiftCatalog {
  gifts: Gift[];
  packs: CoinPack[];
  coins: number;
  /** Yape de la empresa para recargar; null = recargas aún no disponibles. */
  yape: { number: string; name: string } | null;
  /** Cuenta global: monedas globales que cargan los administradores (no recarga por Yape). */
  global?: boolean;
}

/** Evento `gift:sent` que recibe toda la mesa. */
export interface GiftEvent {
  id: string;
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  giftId: string;
  giftName: string;
  count: number;
  coins: number;
  at: string;
}

export type RechargeStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface CoinRecharge {
  id: string;
  coins: number;
  amountCents: number;
  operationCode: string | null;
  securityCode?: string | null;
  status: RechargeStatus;
  note: string | null;
  createdAt: string;
  resolvedAt: string | null;
}
