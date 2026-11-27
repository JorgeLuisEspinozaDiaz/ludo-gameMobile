/**
 * Feed de salas: el refresco actualiza cifras sin mover al jugador de su página.
 */
import { mergeRooms, type DirectoryRoom } from '@/rooms-feed/lib/directory';

const room = (subdomain: string, likes = 0, isLive = true): DirectoryRoom => ({
  subdomain,
  name: subdomain,
  logoUrl: null,
  palette: null,
  idleImageUrl: null,
  game: 'ludo',
  isLive,
  reconnecting: false,
  likes,
  viewerCount: 0,
  startedAt: null,
  scheduledAt: null,
});

describe('mergeRooms', () => {
  it('la primera carga respeta el orden del servidor (más corazones primero)', () => {
    const next = [room('pequitas', 90), room('ludo-parchis', 10)];
    expect(mergeRooms([], next, null).map(r => r.subdomain)).toEqual([
      'pequitas',
      'ludo-parchis',
    ]);
  });

  it('conserva el orden actual aunque cambien los corazones', () => {
    const current = [room('pequitas', 90), room('ludo-parchis', 10)];
    const next = [room('ludo-parchis', 500), room('pequitas', 95)];
    const merged = mergeRooms(current, next, 'pequitas');
    expect(merged.map(r => r.subdomain)).toEqual(['pequitas', 'ludo-parchis']);
    expect(merged[1]!.likes).toBe(500);
  });

  it('las salas nuevas van al final', () => {
    const merged = mergeRooms([room('a')], [room('b'), room('a')], 'a');
    expect(merged.map(r => r.subdomain)).toEqual(['a', 'b']);
  });

  it('quita las que salieron, salvo la que el jugador está mirando', () => {
    const current = [room('a'), room('b'), room('c')];
    const merged = mergeRooms(current, [room('c')], 'b');
    expect(merged.map(r => r.subdomain)).toEqual(['b', 'c']);
    expect(merged[0]!.isLive).toBe(false);
  });
});
