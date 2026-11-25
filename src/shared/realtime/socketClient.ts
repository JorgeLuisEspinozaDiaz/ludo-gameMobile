import { io, type Socket } from 'socket.io-client';
import { create } from 'zustand';
import { originFor } from '@/shared/config/app.config';
import type { Ack } from '@/shared/types/api';

/**
 * Conexión en tiempo real con la sala (Socket.io), mismo handshake que la web:
 * `auth: { token, tenant }` (o `{ guest: true, tenant }` para espectadores), `query.tenant`
 * y `x-tenant-id`. Cada dominio registra sus eventos con `on()` (ver app/realtime).
 */
interface RealtimeState {
  socket: Socket | null;
  connected: boolean;
}

export const useRealtimeStore = create<RealtimeState>(() => ({
  socket: null,
  connected: false,
}));

export function openSocket(tenant: string, token: string | null): Socket {
  const socket = io(originFor(tenant), {
    path: '/socket.io',
    auth: token ? { token, tenant } : { guest: true, tenant },
    query: { tenant },
    extraHeaders: { 'x-tenant-id': tenant },
    transports: ['websocket', 'polling'],
    autoConnect: false,
  });
  useRealtimeStore.setState({ socket, connected: false });
  socket.on(
    'connect',
    () =>
      useRealtimeStore.getState().socket === socket &&
      useRealtimeStore.setState({ connected: true }),
  );
  socket.on(
    'disconnect',
    () =>
      useRealtimeStore.getState().socket === socket &&
      useRealtimeStore.setState({ connected: false }),
  );
  return socket;
}

export function closeSocket(
  socket: Socket | null = useRealtimeStore.getState().socket,
) {
  socket?.removeAllListeners();
  socket?.disconnect();
  if (useRealtimeStore.getState().socket === socket)
    useRealtimeStore.setState({ socket: null, connected: false });
}

/** Escucha solo mientras ese socket siga siendo el vigente (evita eventos de una sesión anterior). */
export function scopedOn(socket: Socket) {
  return <A extends unknown[]>(
    event: string,
    handler: (...args: A) => void,
  ) => {
    socket.on(event, (...args: unknown[]) => {
      if (useRealtimeStore.getState().socket !== socket) return;
      handler(...(args as A));
    });
  };
}
export type ScopedOn = ReturnType<typeof scopedOn>;

/** Emite y espera el ack del servidor ({ ok, data } | { ok: false, error }). */
export async function emitAck<T>(
  event: string,
  payload?: unknown,
): Promise<Ack<T>> {
  const socket = useRealtimeStore.getState().socket;
  if (!socket?.connected)
    return { ok: false, error: 'Sin conexión con el servidor' };
  try {
    return await socket.timeout(8000).emitWithAck(event, payload);
  } catch {
    return { ok: false, error: 'El servidor no respondió a tiempo' };
  }
}

export function emit(event: string, payload?: unknown) {
  useRealtimeStore.getState().socket?.emit(event, payload, () => undefined);
}
