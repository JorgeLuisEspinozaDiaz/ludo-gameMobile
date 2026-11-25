import { NativeModules } from 'react-native';
import { http, getHttpTenant, hasHttpToken } from '@/shared/api/httpClient';
import { originFor } from '@/shared/config/app.config';

/**
 * LiveKit nativo (WebRTC). En esta app (React Native CLI) el módulo nativo se compila con la
 * app, así que siempre está; si faltara (build mal enlazada) se muestra un aviso en lugar de
 * cerrarse. `registerGlobals()` se llama en index.js antes que todo.
 */
export const hasNativeWebRTC = NativeModules.LKRNWebRTCModule != null;

interface TokenResponse {
  token: string;
  room: string;
  /** null = usar el proxy del mismo dominio (/livekit), como la web. */
  url: string | null;
}

/** Permiso para mirar el en vivo: mismo endpoint que la web (POST /api/live/token). */
export async function liveRoomAccess() {
  const tenant = getHttpTenant();
  if (!tenant) throw new Error('Sin sala');
  const res = hasHttpToken()
    ? await http.post<TokenResponse>('/live/token', { role: 'viewer' })
    : await http.post<TokenResponse>('/public/live-token');
  const url = res.url ?? `${originFor(tenant).replace(/^http/, 'ws')}/livekit`;
  return { url, token: res.token };
}
