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
import { bindGiftsRealtime, useGiftsStore } from '@/gifts';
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
  useGiftsStore.getState().reset();
}

/**
 * Conexión en tiempo real de la sala VISIBLE del feed: con el token del jugador si tiene cuenta
 * en ella, o como espectador (`guest`) si no. Cada dominio (board, backpack, ranking, rewards,
 * live-room, challenges) registra sus eventos. Al deslizar a otra sala se cierra y se abre otra.
 * Mismo handshake y mismos eventos que frontend/src/store/useGameStore.ts.
 */
export function useRealtimeSession() {
  const tenantKey = useSessionStore(s => s.tenantKey);
  const token = useSessionStore(s => s.token);
  const tenantReady = useSessionStore(s => Boolean(s.tenant));

  useEffect(() => {
    if (!tenantKey || !tenantReady) return;
    const socket = openSocket(tenantKey, token);
    const on = scopedOn(socket);
    const me = () => useSessionStore.getState().session?.userId;

    on('connect', () => {
      const s = useSessionStore.getState();
      // Al reconectar pudo cambiar el plan, los roles o la marca de la sala.
      if (token) void s.loadAccess();
      void s.loadTenant();
      // Espectador con una solicitud de acceso pendiente: escucha la respuesta al instante.
      if (!token && s.pendingRequest)
        socket.emit('access:watch', {
          id: s.pendingRequest.id,
          token: s.pendingRequest.token,
        });
    });
    // El organizador respondió la solicitud: se reclama (aprobada → entra sola, sin PIN).
    on(
      'access:approved',
      () => void useSessionStore.getState().checkAccessRequest(tenantKey),
    );
    on(
      'access:rejected',
      () => void useSessionStore.getState().checkAccessRequest(tenantKey),
    );
    // La cuenta se abrió con su PIN en otro dispositivo (traspaso de la sesión única).
    on(
      'session:moved',
      () =>
        void useSessionStore.getState().logout({
          remote: false,
          notice:
            'Tu cuenta se abrió en otro dispositivo (web u otro celular). Para jugar aquí otra vez, entra con tu PIN.',
        }),
    );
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
      } else if (err.message === 'unauthorized' && token) {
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
    // La consola activó o quitó un módulo (p. ej. Regalos) o cambió el plan: el ícono de regalos,
    // la recarga y las animaciones aparecen o se van al instante (también para espectadores).
    on('access:changed', () => {
      const s = useSessionStore.getState();
      void s.loadTenant();
      if (token) void s.loadAccess();
    });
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
    bindGiftsRealtime(on);
    bindLiveRoomRealtime(on, me, patch =>
      useSessionStore.getState().patchSelf(patch),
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
      // Solicitudes de acceso aprobadas mientras la app estaba cerrada.
      void s.checkAllAccessRequests();
    });
    return () => sub.remove();
  }, []);
}
