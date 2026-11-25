import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useSessionStore } from '@/auth';
import {
  bindBackpackRealtime,
  useBackpackStore,
} from '@/backpack/store/backpackStore';
import { bindBoardRealtime, useBoardStore } from '@/board/store/boardStore';
import {
  bindChallengesRealtime,
  useChallengesStore,
} from '@/challenges/store/challengesStore';
import {
  bindLiveRoomRealtime,
  useLiveRoomStore,
} from '@/live-room/store/liveRoomStore';
import {
  bindRankingRealtime,
  useRankingStore,
} from '@/ranking/store/rankingStore';
import {
  bindRewardsRealtime,
  useRewardsStore,
} from '@/rewards/store/rewardsStore';
import { queryClient } from '@/shared/api/queryClient';
import {
  closeSocket,
  openSocket,
  scopedOn,
} from '@/shared/realtime/socketClient';
import { toast } from '@/shared/ui';
import { GAMES, gameOf } from '@/board/lib/games';

/** Limpia todo el estado de la sala (al salir, cambiar de cuenta o de sala). */
function resetRoomState() {
  useBoardStore.getState().reset();
  useBackpackStore.getState().reset();
  useRankingStore.getState().reset();
  useRewardsStore.getState().reset();
  useLiveRoomStore.getState().reset();
  useChallengesStore.getState().reset();
}

/**
 * Conexión en tiempo real de la sesión: abre el socket con el token del jugador, y cada
 * dominio (board, backpack, ranking, rewards, live-room, challenges) registra sus eventos.
 * Mismo handshake y mismos eventos que frontend/src/store/useGameStore.ts.
 */
export function useRealtimeSession() {
  const tenantKey = useSessionStore(s => s.tenantKey);
  const token = useSessionStore(s => s.token);
  const tenantReady = useSessionStore(s => Boolean(s.tenant));

  useEffect(() => {
    if (!tenantKey || !token || !tenantReady) return;
    const socket = openSocket(tenantKey, token);
    const on = scopedOn(socket);
    const me = () => useSessionStore.getState().session?.userId;

    on('connect', () => {
      // Al reconectar pudo cambiar el plan, los roles o la marca de la sala.
      void useSessionStore.getState().loadAccess();
      void useSessionStore.getState().loadTenant();
    });
    on('disconnect', (reason: string) => {
      if (useSessionStore.getState().tenantError?.code === 'IP_BLOCKED') return;
      // El servidor cortó (sesión cerrada por el organizador…): reintento; si el token ya no
      // vale, el handshake falla con "unauthorized" y se sale.
      if (reason === 'io server disconnect')
        setTimeout(() => socket.connect(), 500);
    });
    on('connect_error', (err: Error) => {
      const session = useSessionStore.getState();
      if (err.message === 'tenant_not_found') {
        useSessionStore.setState({
          tenantError: {
            code: 'TENANT_NOT_FOUND',
            message: 'Esta sala no existe o no está disponible',
          },
        });
        socket.disconnect();
      } else if (err.message === 'ip_blocked') {
        useSessionStore.setState({
          tenantError: {
            code: 'IP_BLOCKED',
            message: 'Tu acceso a esta sala fue restringido por el organizador',
          },
        });
        socket.disconnect();
      } else if (err.message === 'unauthorized') {
        void session.logout({
          remote: false,
          notice:
            'Tu sesión se cerró: expiró, el organizador la cerró o tu cuenta está desactivada. Vuelve a entrar.',
        });
      }
    });
    on('access:blocked', (ev: { message?: string }) => {
      useSessionStore.setState({
        tenantError: {
          code: 'IP_BLOCKED',
          message:
            ev?.message ??
            'Tu acceso a esta sala fue restringido por el organizador',
        },
      });
    });
    on('tenant:branding', () => void useSessionStore.getState().loadTenant());
    on('game:changed', async () => {
      const before = useSessionStore.getState().tenant?.game;
      await useSessionStore.getState().loadTenant();
      const now = useSessionStore.getState().tenant?.game;
      if (now && before && now !== before)
        toast.info(
          `${GAMES[gameOf(now)].emoji} ¡Ahora jugamos ${
            GAMES[gameOf(now)].name
          }!`,
        );
    });

    bindBoardRealtime(on, me);
    bindBackpackRealtime(on);
    bindRankingRealtime(on);
    bindRewardsRealtime(on);
    bindChallengesRealtime(on);
    bindLiveRoomRealtime(on, me, name =>
      useSessionStore.getState().renameSelf(name),
    );

    socket.connect();
    return () => {
      closeSocket(socket);
      resetRoomState();
      queryClient.removeQueries({ queryKey: ['api', tenantKey] });
    };
  }, [tenantKey, token, tenantReady]);

  // Al volver a la app: permisos, marca y reconexión (como `visibilitychange` en la web).
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state !== 'active') return;
      const s = useSessionStore.getState();
      void s.loadTenant();
      void s.loadAccess();
    });
    return () => sub.remove();
  }, []);
}
