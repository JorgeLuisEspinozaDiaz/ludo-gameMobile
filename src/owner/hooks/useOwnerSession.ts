import { useEffect } from 'react';
import { AppState } from 'react-native';
import { nativeApp } from '@/shared/native/nativeApp';
import { ownerRequest } from '../lib/ownerApi';
import { useOwnerStore } from '../store/ownerStore';
import { useGlobalPlay } from './useGlobalPlay';

/**
 * Vive en la raíz de la app: carga la sesión de cuenta global guardada, entra con ella a la sala
 * visible y, si tiene corona, registra este celular para los avisos de recargas y retiros y
 * refresca los contadores al volver a la app.
 */
export function useOwnerSession() {
  // Cuenta global abierta: entra sola a la sala visible como jugador.
  useGlobalPlay();
  const token = useOwnerStore(s => s.token);
  const isOwner = useOwnerStore(s => !!s.account?.isOwner);

  useEffect(() => {
    void useOwnerStore.getState().boot();
  }, []);

  useEffect(() => {
    if (!token || !isOwner) return;
    void (async () => {
      const pushToken = await nativeApp.pushToken();
      if (pushToken) await ownerRequest('/auth/push', { body: { token: pushToken }, token }).catch(() => undefined);
    })();
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') void useOwnerStore.getState().refreshSummary();
    });
    return () => sub.remove();
  }, [token, isOwner]);
}
