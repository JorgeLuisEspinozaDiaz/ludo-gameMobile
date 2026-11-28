// Contratos REST y Socket.io: copia fiel de frontend/src/lib/types.ts (misma API que la web).

export type LudoColor =
  | 'RED'
  | 'GREEN'
  | 'YELLOW'
  | 'ORANGE'
  | 'PURPLE'
  | 'BLUE';
export type Role = 'ADMIN' | 'USER' | 'COADMIN' | 'COORDINATOR';
export type RoundStatus = 'OPEN' | 'CLOSED' | 'FINISHED';
export type PaymentMethod = 'YAPE' | 'PLIN' | 'CASH' | 'OTHER';
export type WalletTxType =
  | 'PURCHASE'
  | 'PURCHASE_REVERSAL'
  | 'PAYMENT'
  | 'PRIZE'
  | 'POINTS_REDEMPTION'
  | 'ADJUSTMENT'
  | 'PRIZE_REVERSAL'
  | 'LEAGUE_PRIZE'
  | 'WITHDRAWAL'
  | 'WELCOME_BONUS'
  | 'ATTENDANCE_BONUS'
  | 'REFERRAL_COMMISSION';
export type PointReason =
  | 'PURCHASE_BASE'
  | 'PROMO_MULTIPLIER'
  | 'REDEMPTION'
  | 'REWARD'
  | 'REWARD_REFUND'
  | 'LEAGUE_REDEMPTION'
  | 'EXPIRATION'
  | 'MANUAL_RESET'
  | 'SCHEDULED_RESET'
  | 'ROUND_REVERSAL'
  | 'MANUAL_ADJUST';
export type RewardType = 'BALANCE' | 'ITEM';
export type RedemptionStatus =
  | 'COMPLETED'
  | 'PENDING'
  | 'DELIVERED'
  | 'CANCELLED';

export interface Reward {
  id: string;
  /** Juego al que pertenece (ludo | bingo); null = todos. */
  game?: string | null;
  title: string;
  description: string | null;
  emoji: string;
  /** Foto del premio físico (null = se muestra el ícono). */
  imageUrl?: string | null;
  pointsCost: number;
  type: RewardType;
  valueCents: number;
  stock: number | null;
  redeemedCount: number;
  /** null = ilimitado */
  remaining: number | null;
  isActive: boolean;
  createdAt: string;
}

export interface MyRedemption {
  id: string;
  rewardTitle: string;
  rewardType: RewardType;
  pointsSpent: number;
  valueCents: number;
  status: RedemptionStatus;
  createdAt: string;
}

export interface AdminRedemption extends MyRedemption {
  rewardId: string;
  emoji: string;
  resolvedAt: string | null;
  userId: string;
  username: string;
  displayName: string;
  phone: string | null;
}

export interface Session {
  userId: string;
  username: string;
  displayName: string;
  /** Foto de perfil (ruta /api/media/…); null o ausente = inicial. */
  avatarUrl?: string | null;
  role: Role;
  tenantId: string;
  tenantSlug: string;
  tenantName: string;
}

export interface RoundColorState {
  color: LudoColor;
  totalSlots: number;
  soldSlots: number;
  remainingSlots: number;
  multiplier: number;
  /** Compradores de este color en la ronda, en orden de llegada. */
  buyers: { userId: string; displayName: string; quantity: number }[];
}

export interface RoundState {
  id: string;
  number: number;
  status: RoundStatus;
  winnerColor: LudoColor | null;
  openedAt: string;
  closedAt: string | null;
  finishedAt: string | null;
  slotPriceCents: number;
  prizePerSlotCents: number;
  maxSlotsPerPurchase: number;
  allowBuyAll: boolean;
  /** Juego de la ronda (ludo | bingo). */
  game?: string;
  /** Bingo: sorteo en curso o terminado (todos animan las mismas bolillas). */
  draw?: BingoDraw | null;
  colors: RoundColorState[];
}

export interface BingoDraw {
  /** Bolillas en orden (hasta que un número llega a `winCount`). */
  draws: number[];
  regular: number;
  drawMs: number;
  startedAt: string;
  /** Hora del servidor al enviar el estado (para sincronizar relojes). */
  serverNow: string;
  /** Primero en llegar a N apariciones gana. */
  winCount?: number;
}

export interface PurchaseView {
  id: string;
  roundId: string;
  roundNumber: number;
  userId: string;
  username: string;
  displayName: string;
  /** Quien paga / debe (puede diferir del dueño si fueron regaladas). */
  payerId?: string;
  payerName?: string;
  payerUsername?: string;
  color: LudoColor;
  quantity: number;
  amountCents: number;
  multiplier: number;
  status: 'ACTIVE' | 'REMOVED';
  paymentStatus: 'PENDING' | 'PAID';
  prizeCents: number;
  pointsAwarded: number;
  createdAt: string;
  gifted?: boolean;
}

export interface WalletTx {
  id: string;
  type: WalletTxType;
  amountCents: number;
  balanceAfterCents: number;
  method: PaymentMethod | null;
  note: string | null;
  createdAt: string;
}

export interface PointLogItem {
  id: string;
  reason: PointReason;
  points: number;
  balanceAfter: number;
  note?: string | null;
  createdAt: string;
}

/** Puntos disponibles con su vencimiento efectivo (lote o reinicio programado). */
export interface ExpiringSummary {
  scheduledResetAt: string | null;
  nextExpiresAt: string | null;
  nextPoints: number;
  withoutExpiry: number;
  lots: { points: number; expiresAt: string; earnedAt: string }[];
}

export interface Backpack {
  userId: string;
  balanceCents: number;
  withdrawableBalanceCents: number;
  bonusBalanceCents: number;
  /** Puntos disponibles para canjear (bajan con canjes, vencimientos y reinicios). */
  points: number;
  /** Puntos de ranking (históricos): definen la liga y nunca bajan por canjes. */
  rankingPoints: number;
  expiring: ExpiringSummary;
  redeemPoints: number;
  redeemValueCents: number;
  pendingDebtCents: number;
  pendingPurchases: PurchaseView[];
  roundPurchases: PurchaseView[];
  transactions: WalletTx[];
  pointLogs: PointLogItem[];
  redemptions: MyRedemption[];
}

export interface AdminRoundDetail {
  roundId: string;
  number: number;
  status: RoundStatus;
  purchases: PurchaseView[];
}

export interface Debtor {
  userId: string;
  username: string;
  displayName: string;
  balanceCents: number;
  pendingPurchases: PurchaseView[];
}

export interface RankingEntry {
  position: number;
  userId: string;
  displayName: string;
  rankingPoints: number;
  /** Disponibles (dato secundario). */
  points: number;
}

/** Fanfarria de sala: ingreso del TOP 1 o nuevo rey del ranking. */
export interface RankingAlert {
  kind: 'enter' | 'crown';
  userId: string;
  displayName: string;
  rankingPoints: number;
  roomName: string;
}

/** Aviso de compra solo para staff (toast + audio). */
export interface AdminPurchaseEvent {
  displayName: string;
  color: LudoColor;
  quantity: number;
  at: string;
}

export interface PublicPlayer {
  userId: string;
  displayName: string;
  /** null en la lista pública: el saldo de los demás es privado (solo lo ve el staff). */
  balanceCents: number | null;
  points: number;
  rankingPoints: number;
  /** Conectado a la sala ahora mismo. */
  online: boolean;
  roundSlots: { color: LudoColor; quantity: number }[];
  totalRoundSlots: number;
}

export interface PublicBackpacks {
  enabled: boolean;
  roundNumber: number | null;
  players: PublicPlayer[];
}

export interface AdminUser {
  id: string;
  username: string;
  displayName: string;
  phone: string | null;
  role: Role;
  isActive: boolean;
  balanceCents: number;
  points: number;
  rankingPoints: number;
  createdAt: string;
  slots: number;
  spentCents: number;
  prizeCents: number;
  lastPurchaseAt: string | null;
  /** Mesa del jugador: id del co-administrador dueño (null = mesa principal del admin). */
  ownerId: string | null;
  ownerName: string | null;
  createdById: string | null;
  createdByName: string | null;
  /** Compartido por el admin con este co-administrador: solo consulta. */
  readOnly?: boolean;
  /** Sesión única: hay un navegador/dispositivo con la sesión abierta. */
  sessionActive: boolean;
  sessionStartedAt: string | null;
}

export interface TenantSettings {
  id: string;
  slug: string;
  name: string;
  brandName: string | null;
  brandLogoUrl: string | null;
  liveIdleImageUrl: string | null;
  liveStartingImageUrl: string | null;
  liveIdleMobileImageUrl: string | null;
  liveStartingMobileImageUrl: string | null;
  crownImageUrl: string | null;
  palette: unknown;
  slotPriceCents: number;
  prizePerSlotCents: number;
  slotsPerColor: number;
  maxSlotsPerPurchase: number;
  allowBuyAll: boolean;
  showPublicBackpacks: boolean;
  redeemPoints: number;
  redeemValueCents: number;
  activeGame?: string;
  bingoMaxNumber?: number;
  bingoDraws?: number;
  bingoDrawMs?: number;
  bingoSlotsPerNumber?: number;
  bingoSlotPriceCents?: number;
  bingoPrizePerSlotCents?: number;
  /** true = ánfora automática; false = stream + declarar número a mano. */
  bingoMachineEnabled?: boolean;
  /** Primero en repetirse N veces gana (por defecto 5). */
  bingoWinCount?: number;
  pointsValidityDays: number | null;
  yapeNumber: string | null;
  yapeName: string | null;
  welcomeMessage: string | null;
  welcomeBonusEnabled: boolean;
  welcomeBonusCents: number;
  welcomeMinSpendCents: number;
  attendanceBonusEnabled: boolean;
  attendanceMinDays: number;
  attendanceMinSpendCents: number;
  attendanceBonusCents: number;
  attendancePercent: number;
  referralEnabled: boolean;
  referralPercent: number;
}

export type WithdrawalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface WithdrawalRequest {
  id: string;
  userId: string;
  amountCents: number;
  status: WithdrawalStatus;
  method: PaymentMethod | null;
  reference: string | null;
  note: string | null;
  createdAt: string;
  resolvedAt: string | null;
  user?: {
    displayName: string;
    username: string;
    phone: string | null;
    balanceCents: number;
  };
}

export interface DashboardSummary {
  users: { total: number; active: number; newThisWeek: number };
  roundsPlayed: number;
  sales: {
    totalCents: number;
    slots: number;
    todayCents: number;
    todaySlots: number;
  };
  prizesCents: number;
  marginCents: number;
  payments: { totalCents: number; todayCents: number };
  debt: { totalCents: number; debtors: number };
  creditCents: number;
  pointsOutstanding: number;
  byColor: { color: LudoColor; wins: number; slots: number; cents: number }[];
  lastRounds: {
    number: number;
    winnerColor: LudoColor | null;
    salesCents: number;
    prizeCents: number;
    players: number;
  }[];
  topBuyers: {
    userId: string;
    displayName: string;
    slots: number;
    cents: number;
  }[];
}

export interface TenantUser {
  id: string;
  username: string;
  displayName: string;
  balanceCents: number;
  points: number;
  rankingPoints: number;
}

export interface RoundHistoryItem {
  id: string;
  number: number;
  status: RoundStatus;
  /** Mesa de la ronda (id del co-administrador; null = mesa principal) y su operador. */
  ownerId: string | null;
  ownerName: string | null;
  /** Quién abrió la ronda y quién declaró el ganador (admin, coordinador o co-administrador). */
  openedByName?: string | null;
  finishedByName?: string | null;
  winnerColor: LudoColor | null;
  openedAt: string;
  finishedAt: string | null;
  participants: number;
  slotsSold: number;
  amountCents: number;
  prizeCents: number;
  purchases: PurchaseView[];
  /** Soft-delete: oculta a jugadores (el admin sí la ve). */
  playerHiddenAt?: string | null;
  liveSessionId?: string | null;
}

export interface RoundFinishedEvent {
  roundId: string;
  number: number;
  winnerColor: LudoColor;
  winners: {
    userId: string;
    displayName: string;
    prizeCents: number;
    slots: number;
  }[];
}

/** Solo staff: alguien entró o salió de la sala (socket). */
export interface PresenceEvent {
  userId: string;
  displayName: string;
  role: Role;
  online: boolean;
  /** `logout`: pulsó "Salir". `closed`: cerró la pestaña o perdió la conexión. */
  reason?: 'logout' | 'closed';
  at: string;
}

export interface PresenceInfo {
  online: boolean;
  reason?: PresenceEvent['reason'];
  at: string;
}

export interface LiveMedia {
  camera: boolean;
  mic: boolean;
  screen: boolean;
  screenAudio: boolean;
}

export interface LiveState {
  isLive: boolean;
  /** El emisor se desconectó (recarga, red); el en vivo sigue abierto unos minutos esperándolo. */
  reconnecting: boolean;
  broadcasterUserId: string | null;
  broadcasterName: string | null;
  startedAt: string | null;
  /** Hora anunciada de inicio (ISO). Con en vivo apagado, el jugador ve cuenta regresiva. */
  scheduledAt: string | null;
  media: LiveMedia;
  viewerCount: number;
  guests: { userId: string; displayName: string }[];
  /** Corazones de todos en la sala durante esta transmisión. */
  likes?: number;
}

/** Quién está viendo ahora (ojito): jugadores conectados por nombre + invitados sin cuenta. */
export interface AudienceList {
  users: { userId: string; displayName: string }[];
  total: number;
  guests: number;
}

export interface ChatMessage {
  id: string;
  userId: string;
  displayName: string;
  /** Foto de perfil del autor (backend anterior: ausente). */
  avatarUrl?: string | null;
  role: Role;
  isGuest: boolean;
  text: string;
  at: string;
}

export type Ack<T = unknown> =
  | { ok: true; data: T }
  | { ok: false; error: string };
