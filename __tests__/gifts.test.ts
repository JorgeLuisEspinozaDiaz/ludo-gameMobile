import { isBigGift } from '../src/gifts/catalog';
import { useGiftsStore } from '../src/gifts/store/giftsStore';
import type { GiftEvent } from '../src/gifts/types';

const ev = (over: Partial<GiftEvent>): GiftEvent => ({
  id: Math.random().toString(36).slice(2),
  userId: 'u1',
  displayName: 'Jorge',
  avatarUrl: null,
  giftId: 'dado',
  giftName: 'Dado',
  count: 1,
  coins: 1,
  at: new Date().toISOString(),
  ...over,
});

describe('regalos recibidos', () => {
  beforeEach(() => useGiftsStore.getState().reset());

  it('suma el combo del mismo jugador y regalo', () => {
    const { receive } = useGiftsStore.getState();
    receive(ev({}));
    receive(ev({}));
    receive(ev({ count: 3 }));
    const { banners } = useGiftsStore.getState();
    expect(banners).toHaveLength(1);
    expect(banners[0].combo).toBe(5);
  });

  it('otro regalo u otro jugador abre otro aviso (máx. 2)', () => {
    const { receive } = useGiftsStore.getState();
    receive(ev({}));
    receive(ev({ giftId: 'ficha', giftName: 'Ficha' }));
    receive(ev({ userId: 'u2', displayName: 'Ana' }));
    const { banners } = useGiftsStore.getState();
    expect(banners).toHaveLength(2);
    expect(banners.map(b => b.event.giftId)).toEqual(['ficha', 'dado']);
  });

  it('los regalos grandes van a la animación a pantalla completa', () => {
    useGiftsStore
      .getState()
      .receive(ev({ giftId: 'corona', giftName: 'Corona del rey' }));
    const s = useGiftsStore.getState();
    expect(s.banners).toHaveLength(0);
    expect(s.fxQueue).toHaveLength(1);
    expect(isBigGift('rey-ludo')).toBe(true);
    expect(isBigGift('trebol')).toBe(false);
  });

  it('un regalo chico con video también se anima, pero no en cada combo', () => {
    useGiftsStore.setState({ videos: new Set(['dado']) });
    const { receive } = useGiftsStore.getState();
    receive(ev({}));
    receive(ev({}));
    receive(ev({ giftId: 'trebol', giftName: 'Trébol' }));
    const s = useGiftsStore.getState();
    expect(s.fxQueue.map(e => e.giftId)).toEqual(['dado']);
    expect(s.banners).toHaveLength(2);
  });
});
