/** Respuesta de GET /api/tenant/public (igual que frontend/src/lib/tenant.ts). */
export interface TenantPublicInfo {
  id: string;
  name: string;
  subdomain: string;
  brandName: string | null;
  brandLogoUrl: string | null;
  liveIdleImageUrl: string | null;
  liveStartingImageUrl: string | null;
  liveIdleMobileImageUrl: string | null;
  liveStartingMobileImageUrl: string | null;
  palette: unknown;
  crownImageUrl: string | null;
  yapeNumber: string | null;
  yapeName: string | null;
  welcomeMessage: string | null;
  game?: string;
  games?: string[];
  bingoMachineEnabled?: boolean;
  bingoWinCount?: number;
  /** Módulo Regalos activo (lo activa la consola por sala): botón de regalos, recarga y animaciones. */
  giftsEnabled?: boolean;
  /** Calidad máxima del en vivo para los espectadores (consola). Sin valor = sin tope. */
  liveMaxQuality?: 'low' | 'medium' | 'high';
}

/** Nombre de marca (fallback: LudoLive). */
export const brandTitle = (tenant: TenantPublicInfo | null | undefined) =>
  tenant?.brandName?.trim() || 'LudoLive';
