import { useMutation } from '@tanstack/react-query';
import { ApiError, http } from '@/shared/api/httpClient';
import { toast } from '@/shared/ui';
import type { Session } from '@/shared/types/api';
import { useSessionStore } from '../store/sessionStore';

interface PinLoginVars {
  pin: string;
  /** Enlace personal (?u=usuario&pin=…): valida ese usuario. */
  username?: string;
}

/**
 * Ingreso con PIN (POST /auth/pin-login): misma cuenta y misma sesión única que la web.
 * Si el jugador está dentro en la web, el backend responde SESSION_ACTIVE.
 */
export function usePinLogin() {
  return useMutation<
    { token: string; session: Session },
    ApiError,
    PinLoginVars
  >({
    mutationFn: ({ pin, username }) =>
      http.post('/auth/pin-login', {
        pin,
        username,
        referralCode: useSessionStore.getState().referralCode ?? undefined,
      }),
    onSuccess: async res => {
      const store = useSessionStore.getState();
      await store.login(res.token, res.session);
      store.setReferralCode(null);
      toast.success(`¡Bienvenido, ${res.session.displayName}!`);
    },
  });
}
