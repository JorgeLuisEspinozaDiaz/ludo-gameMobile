/**
 * A qué API se conecta la app. Por defecto, la MISMA que usa la web en producción:
 *   https://<sala>.remcode.pe/api        REST
 *   https://<sala>.remcode.pe/socket.io  tiempo real
 *   wss://<sala>.remcode.pe/livekit      video del en vivo
 * Cada request lleva además `x-tenant-id: <sala>` (igual que el frontend web).
 */
export const APP_CONFIG = {
  /** Dominio raíz de producción. */
  baseDomain: 'remcode.pe',
  /** App de UNA sola sala (marca blanca). La app LudoLive muestra todas: null. */
  fixedTenant: null as string | null,
  /**
   * Host de plataforma para el directorio de salas en vivo (`/api/directory/live`, sin sala).
   * Si no responde, la app prueba con la última sala visitada (la ruta es la misma en todas).
   */
  directoryOrigin: 'https://app.remcode.pe',
  /** Último recurso si el host de plataforma no responde (salas de producción conocidas). */
  directoryFallbackTenants: ['pequitas', 'ludo-parchis'] as readonly string[],
  /** Solo desarrollo: origen fijo (p. ej. 'http://10.0.2.2:8080' con el docker-compose local). */
  apiOriginOverride: null as string | null,
  /** Tiempo máximo de una petición REST. */
  requestTimeoutMs: 15_000,
} as const;

export const BASE_DOMAIN = APP_CONFIG.baseDomain;
export const FIXED_TENANT = APP_CONFIG.fixedTenant;
export const DIRECTORY_ORIGIN =
  APP_CONFIG.apiOriginOverride ?? APP_CONFIG.directoryOrigin;

/** Subdominio válido de una sala. */
export const isValidTenantKey = (key: string) =>
  /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/.test(key);

/** "Demo.remcode.pe", "https://demo.remcode.pe/jugar" o "demo" → "demo". */
export function normalizeTenantInput(input: string): string {
  let v = input.trim().toLowerCase();
  v = v.replace(/^[a-z]+:\/\//, '').split(/[/?#]/)[0] ?? '';
  const suffix = `.${BASE_DOMAIN}`;
  if (v.endsWith(suffix)) v = v.slice(0, -suffix.length);
  return v;
}

/** Origen (sin barra final) donde viven /api, /socket.io y /livekit de la sala. */
export function originFor(tenant: string): string {
  return APP_CONFIG.apiOriginOverride ?? `https://${tenant}.${BASE_DOMAIN}`;
}

/** Página pública del en vivo para compartir (/ver), con referido opcional. */
export function watchUrlFor(
  tenant: string,
  referralCode?: string | null,
): string {
  const base = `https://${tenant}.${BASE_DOMAIN}/ver`;
  return referralCode
    ? `${base}?ref=${encodeURIComponent(referralCode)}`
    : base;
}

/** `/api/media/...` → URL absoluta de la sala (los `data:` y `https:` se dejan igual). */
export function absoluteUrl(
  tenant: string | null,
  url: string | null | undefined,
): string | null {
  if (!url) return null;
  if (/^(https?:|data:)/i.test(url)) return url;
  if (!tenant) return null;
  return `${originFor(tenant)}${url.startsWith('/') ? '' : '/'}${url}`;
}
