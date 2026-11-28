import { create } from 'zustand';
import { emit, emitAck, type ScopedOn } from '@/shared/realtime/socketClient';
import type {
  AudienceList,
  ChatMessage,
  LiveState,
  PublicBackpacks,
} from '@/shared/types/api';
import { toast } from '@/shared/ui/organisms/toastStore';

const CHAT_LIMIT = 150;

export const EMPTY_LIVE: LiveState = {
  isLive: false,
  reconnecting: false,
  broadcasterUserId: null,
  broadcasterName: null,
  startedAt: null,
  scheduledAt: null,
  media: { camera: false, mic: false, screen: false, screenAudio: false },
  viewerCount: 0,
  guests: [],
};

/** Estado del en vivo de la sala: transmisión, chat, me gusta y quién está conectado. */
interface LiveRoomState {
  live: LiveState;
  chat: ChatMessage[];
  lastJoin: { userId: string; displayName: string; at: string } | null;
  /** Si un moderador me silenció: hasta cuándo (ISO). */
  myMutedUntil: string | null;
  invitedBy: string | null;
  /** Jugadores conectados (para regalar casillas solo a quien está en la sala). */
  publicBackpacks: PublicBackpacks | null;
  sendChat(text: string): Promise<boolean>;
  sendLikes(count: number): void;
  fetchAudience(): Promise<AudienceList | null>;
  reset(): void;
}

const INITIAL = {
  live: EMPTY_LIVE,
  chat: [] as ChatMessage[],
  lastJoin: null,
  myMutedUntil: null,
  invitedBy: null,
  publicBackpacks: null,
};

export const useLiveRoomStore = create<LiveRoomState>(set => ({
  ...INITIAL,

  async sendChat(text) {
    let res = await emitAck('chat:send', { text });
    // Límite anti-spam del servidor (~0.7 s entre mensajes): se reintenta solo.
    if (!res.ok && /muy r[aá]pido/i.test(res.error)) {
      await new Promise<void>(r => setTimeout(r, 800));
      res = await emitAck('chat:send', { text });
      if (!res.ok && /muy r[aá]pido/i.test(res.error)) return false;
    }
    if (!res.ok) toast.error(res.error);
    return res.ok;
  },

  sendLikes(count) {
    if (count > 0) emit('live:like', { count });
  },

  async fetchAudience() {
    const res = await emitAck<AudienceList>('live:audience');
    return res.ok ? res.data : null;
  },

  reset: () => set(INITIAL),
}));

export function bindLiveRoomRealtime(
  on: ScopedOn,
  me: () => string | undefined,
  onSelfChanged: (
    patch: Partial<Pick<ChatMessage, 'displayName' | 'avatarUrl'>>,
  ) => void,
) {
  on('live:state', (live: LiveState) =>
    useLiveRoomStore.setState({ live: { ...EMPTY_LIVE, ...live } }),
  );
  on('live:likes', ({ total }: { total: number }) =>
    useLiveRoomStore.setState(s => ({ live: { ...s.live, likes: total } })),
  );
  on('live:invited', ({ by }: { by: string }) => {
    useLiveRoomStore.setState({ invitedBy: by });
    toast.info(`${by} te invitó a la transmisión`);
  });
  on('live:uninvited', () => useLiveRoomStore.setState({ invitedBy: null }));
  on(
    'live:joined',
    (j: { userId: string; displayName: string; at: string }) => {
      if (j.userId !== me()) useLiveRoomStore.setState({ lastJoin: j });
    },
  );
  on('backpacks:public', (publicBackpacks: PublicBackpacks) =>
    useLiveRoomStore.setState({ publicBackpacks }),
  );
  on('chat:history', (chat: ChatMessage[]) =>
    useLiveRoomStore.setState({ chat }),
  );
  on('chat:message', (msg: ChatMessage) =>
    useLiveRoomStore.setState(s => ({
      chat: [...s.chat, msg].slice(-CHAT_LIMIT),
    })),
  );
  on('chat:deleted', ({ messageId }: { messageId: string }) =>
    useLiveRoomStore.setState(s => ({
      chat: s.chat.filter(m => m.id !== messageId),
    })),
  );
  on(
    'chat:muted',
    (ev: { userId: string; until: string | null; by: string | null }) => {
      if (ev.userId !== me()) return;
      useLiveRoomStore.setState({ myMutedUntil: ev.until });
      if (!ev.by) return;
      if (ev.until) {
        const d = new Date(ev.until);
        toast.error(
          `${ev.by} te silenció en el chat hasta las ${String(
            d.getHours(),
          ).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`,
          8000,
        );
      } else {
        toast.success('Ya puedes volver a escribir en el chat');
      }
    },
  );
  on('user:renamed', (ev: { userId: string; displayName: string }) => {
    if (ev.userId === me()) onSelfChanged({ displayName: ev.displayName });
    useLiveRoomStore.setState(s => ({
      chat: s.chat.map(m =>
        m.userId === ev.userId ? { ...m, displayName: ev.displayName } : m,
      ),
      live:
        s.live.broadcasterUserId === ev.userId
          ? { ...s.live, broadcasterName: ev.displayName }
          : s.live,
    }));
  });
  // Foto de perfil nueva (de cualquiera): cambia al instante en sus mensajes del chat.
  on('user:avatar', (ev: { userId: string; avatarUrl: string | null }) => {
    if (ev.userId === me()) onSelfChanged({ avatarUrl: ev.avatarUrl });
    useLiveRoomStore.setState(s => ({
      chat: s.chat.map(m =>
        m.userId === ev.userId ? { ...m, avatarUrl: ev.avatarUrl } : m,
      ),
    }));
  });
}
