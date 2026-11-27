import {
  APP_CONFIG,
  DIRECTORY_ORIGIN,
  originFor,
} from '@/shared/config/app.config';

/** Una sala del feed (GET /api/directory/live). Las URLs son relativas a su propio dominio. */
export interface DirectoryRoom {
  subdomain: string;
  name: string;
  logoUrl: string | null;
  palette: unknown;
  idleImageUrl: string | null;
  game: string;
  isLive: boolean;
  reconnecting: boolean;
  likes: number;
  viewerCount: number;
  startedAt: string | null;
  scheduledAt: string | null;
}

/**
 * Directorio de salas: primero el host de plataforma y, si no responde, el mismo endpoint en
 * otra sala conocida (la ruta es maestra: responde igual en cualquier subdominio).
 */
export async function fetchDirectory(
  knownTenants: readonly string[] = [],
): Promise<DirectoryRoom[]> {
  const origins = [
    DIRECTORY_ORIGIN,
    ...[...knownTenants, ...APP_CONFIG.directoryFallbackTenants].map(t =>
      originFor(t),
    ),
  ].filter((o, i, all) => all.indexOf(o) === i);

  let lastError: unknown = null;
  for (const origin of origins) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8_000);
    try {
      const res = await fetch(`${origin}/api/directory/live`, {
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { rooms?: DirectoryRoom[] };
      return Array.isArray(data.rooms) ? data.rooms : [];
    } catch (err) {
      lastError = err;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error('No se pudo cargar el directorio');
}

/**
 * Refresco del feed sin mover al jugador: las salas que ya estaban conservan su lugar (con sus
 * datos nuevos), las nuevas van al final y las que salieron se quitan, salvo la que está mirando.
 */
export function mergeRooms(
  current: readonly DirectoryRoom[],
  next: readonly DirectoryRoom[],
  keep: string | null,
): DirectoryRoom[] {
  if (!current.length) return [...next];
  const byKey = new Map(next.map(r => [r.subdomain, r]));
  const merged: DirectoryRoom[] = [];
  for (const old of current) {
    const fresh = byKey.get(old.subdomain);
    if (fresh) merged.push(fresh);
    else if (old.subdomain === keep) merged.push({ ...old, isLive: false });
    byKey.delete(old.subdomain);
  }
  return [...merged, ...byKey.values()];
}
