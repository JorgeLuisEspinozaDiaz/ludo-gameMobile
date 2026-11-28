import { create } from 'zustand';
import { ApiError, errorMessage, http } from '@/shared/api/httpClient';
import { nativeApp } from '@/shared/native/nativeApp';
import type { ScopedOn } from '@/shared/realtime/socketClient';
import { toast } from '@/shared/ui/organisms/toastStore';
import { isBigGift } from '../catalog';
import type { GiftCatalog, GiftEvent } from '../types';

/** Mismo jugador + mismo regalo dentro de este lapso = se suma al combo del aviso (x2, x3…). */
export const COMBO_WINDOW_MS = 3500;

export interface GiftBanner {
  key: string;
  event: GiftEvent;
  /** Total acumulado del combo. */
  combo: number;
  updatedAt: number;
}

interface GiftsState {
  catalog: GiftCatalog | null;
  /** Mis monedas en la sala visible (null = aún no se sabe). */
  coins: number | null;
  /** Avisos deslizantes junto al chat (regalos chicos), máx. 2 a la vez. */
  banners: GiftBanner[];
  /**
   * Animaciones en cola, de a una: los grandes siempre (pantalla completa) y los chicos cuando
   * tienen video (al abrir su aviso, no en cada combo).
   */
  fxQueue: GiftEvent[];
  /** Regalos con video en la app (assets/gifts/<id>.mp4). */
  videos: Set<string>;
  loadVideos(): Promise<void>;
  load(): Promise<GiftCatalog | null>;
  /** Envía 1 regalo; false si no se pudo (sin monedas, sin en vivo, red). */
  send(giftId: string): Promise<{ ok: boolean; code?: string }>;
  receive(ev: GiftEvent): void;
  dismissBanner(key: string): void;
  shiftFx(): void;
  setCoins(coins: number): void;
  reset(): void;
}

const INITIAL = {
  catalog: null,
  coins: null,
  banners: [] as GiftBanner[],
  fxQueue: [] as GiftEvent[],
};

export const useGiftsStore = create<GiftsState>((set, get) => ({
  ...INITIAL,
  videos: new Set<string>(),

  async loadVideos() {
    const ids = await nativeApp.giftVideos();
    if (ids.length) set({ videos: new Set(ids) });
  },

  async load() {
    try {
      const catalog = await http.get<GiftCatalog>('/gifts');
      set({ catalog, coins: catalog.coins });
      return catalog;
    } catch {
      return null;
    }
  },

  async send(giftId) {
    const gift = get().catalog?.gifts.find(g => g.id === giftId);
    const before = get().coins;
    if (gift && before !== null) set({ coins: before - gift.coins });
    try {
      const res = await http.post<{ coins: number }>('/gifts/send', {
        giftId,
        count: 1,
      });
      set({ coins: res.coins });
      return { ok: true };
    } catch (err) {
      if (before !== null) set({ coins: before });
      const code = err instanceof ApiError ? err.code : undefined;
      if (code !== 'COINS_LOW') toast.error(errorMessage(err));
      return { ok: false, code };
    }
  },

  receive(ev) {
    const tier = get().catalog?.gifts.find(g => g.id === ev.giftId)?.tier;
    if (isBigGift(ev.giftId, tier)) {
      set(s => ({ fxQueue: [...s.fxQueue, ev].slice(-8) }));
      return;
    }
    const withVideo = get().videos.has(ev.giftId);
    const now = Date.now();
    set(s => {
      const same = s.banners.find(
        b =>
          b.event.userId === ev.userId &&
          b.event.giftId === ev.giftId &&
          now - b.updatedAt < COMBO_WINDOW_MS,
      );
      if (same) {
        return {
          banners: s.banners.map(b =>
            b.key === same.key
              ? { ...b, combo: b.combo + ev.count, updatedAt: now }
              : b,
          ),
        };
      }
      const banner: GiftBanner = {
        key: ev.id,
        event: ev,
        combo: ev.count,
        updatedAt: now,
      };
      return {
        banners: [...s.banners, banner].slice(-2),
        fxQueue: withVideo ? [...s.fxQueue, ev].slice(-8) : s.fxQueue,
      };
    });
  },

  dismissBanner(key) {
    set(s => ({ banners: s.banners.filter(b => b.key !== key) }));
  },

  shiftFx() {
    set(s => ({ fxQueue: s.fxQueue.slice(1) }));
  },

  setCoins(coins) {
    set({ coins });
  },

  reset() {
    set(INITIAL);
  },
}));

/** Eventos de la sala visible: regalos de la mesa y cambios en mis monedas. */
export function bindGiftsRealtime(on: ScopedOn) {
  on('gift:sent', (ev: GiftEvent) => useGiftsStore.getState().receive(ev));
  on('coins:changed', (ev: { coins: number; credited?: number }) => {
    useGiftsStore.getState().setCoins(ev.coins);
    if (ev.credited)
      toast.success(
        `🪙 Se acreditaron ${ev.credited} monedas. ¡A regalar!`,
        6000,
      );
  });
  on('coins:rejected', (ev: { coins: number; note: string | null }) =>
    toast.error(
      `No se confirmó tu recarga de ${ev.coins} monedas${
        ev.note
          ? `: ${ev.note}`
          : '. Revisa tu pago o escríbele al organizador.'
      }`,
      9000,
    ),
  );
}
