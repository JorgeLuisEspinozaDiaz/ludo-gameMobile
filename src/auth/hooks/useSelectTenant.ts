import { useMutation } from '@tanstack/react-query';
import { useSessionStore } from '../store/sessionStore';

/** Valida la sala contra el backend (GET /tenant/public) y la deja activa. */
export function useSelectTenant() {
  return useMutation<void, Error, string>({
    mutationFn: async key => {
      const error = await useSessionStore.getState().selectTenant(key);
      if (error) throw new Error(error);
    },
  });
}
