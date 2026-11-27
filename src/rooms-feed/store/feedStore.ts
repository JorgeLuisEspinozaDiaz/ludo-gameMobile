import { create } from 'zustand';
import { useSessionStore } from '@/auth/store/sessionStore';
import { errorMessage } from '@/shared/api/httpClient';
import {
  fetchDirectory,
  mergeRooms,
  type DirectoryRoom,
} from '../lib/directory';

/**
 * Feed de salas (tipo TikTok): la lista viene del directorio público, ordenada por el backend
 * (en vivo con más corazones primero). Los refrescos actualizan cifras sin reordenar.
 */
interface FeedState {
  rooms: DirectoryRoom[];
  status: 'loading' | 'ready' | 'error';
  error: string | null;
  /** Pedido de mostrar una sala (enlace ludolive://sala/x o "Mis salas"). */
  focus: { key: string; at: number } | null;
  load(): Promise<void>;
  refresh(): Promise<void>;
  focusRoom(key: string): void;
}

/** Sala que no vino en el directorio (oculta en la app) pero el jugador quiere abrir. */
const placeholder = (subdomain: string): DirectoryRoom => ({
  subdomain,
  name: subdomain,
  logoUrl: null,
  palette: null,
  idleImageUrl: null,
  game: 'ludo',
  isLive: false,
  reconnecting: false,
  likes: 0,
  viewerCount: 0,
  startedAt: null,
  scheduledAt: null,
});

const known = () => {
  const s = useSessionStore.getState();
  return [...(s.tenantKey ? [s.tenantKey] : []), ...s.mySalas];
};

export const useFeedStore = create<FeedState>((set, get) => ({
  rooms: [],
  status: 'loading',
  error: null,
  focus: null,

  async load() {
    set({ status: 'loading', error: null });
    try {
      const rooms = await fetchDirectory(known());
      // Un enlace pidió una sala que no vino en el directorio: se agrega para poder abrirla.
      const focus = get().focus;
      if (focus && !rooms.some(r => r.subdomain === focus.key))
        rooms.unshift(placeholder(focus.key));
      set({ rooms, status: 'ready' });
    } catch (err) {
      set({ status: 'error', error: errorMessage(err) });
    }
  },

  async refresh() {
    if (get().status !== 'ready') return;
    try {
      const next = await fetchDirectory(known());
      const keep = useSessionStore.getState().tenantKey;
      set(s => ({ rooms: mergeRooms(s.rooms, next, keep) }));
    } catch {
      /* sin internet: se conserva la lista y se reintenta en el próximo ciclo */
    }
  },

  focusRoom(key) {
    const rooms = get().rooms;
    if (!rooms.some(r => r.subdomain === key))
      set({ rooms: [placeholder(key), ...rooms] });
    set({ focus: { key, at: Date.now() } });
  },
}));
