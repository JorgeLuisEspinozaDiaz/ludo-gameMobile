import { useState } from 'react';
import { useSessionStore } from '@/auth';
import { errorMessage, http } from '@/shared/api/httpClient';
import { nativeApp } from '@/shared/native/nativeApp';
import { toast } from '@/shared/ui';

/** Lado de la foto de perfil en px: nítida en el menú (64 dp) y liviana para el chat. */
const AVATAR_SIZE = 512;

/**
 * Foto de perfil del jugador en la sala visible: elegirla de la galería (recorte cuadrado nativo),
 * subirla y quitarla. El backend la propaga al chat (`user:avatar`); aquí se guarda con la sesión.
 */
export function useProfilePhoto() {
  const [busy, setBusy] = useState(false);
  const patchSelf = useSessionStore(s => s.patchSelf);

  const change = async () => {
    if (busy) return;
    let uri: string | null;
    try {
      uri = await nativeApp.pickAvatar(AVATAR_SIZE);
    } catch (err) {
      toast.error(errorMessage(err));
      return;
    }
    if (!uri) return;
    setBusy(true);
    try {
      const form = new FormData();
      // React Native sube el archivo local a partir de { uri, type, name }.
      form.append('file', {
        uri,
        type: 'image/jpeg',
        name: 'avatar.jpg',
      } as unknown as Blob);
      const { avatarUrl } = await http.post<{ avatarUrl: string }>(
        '/profile/avatar',
        form,
      );
      patchSelf({ avatarUrl });
      toast.success('Tu foto ya se ve en el chat');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await http.delete('/profile/avatar');
      patchSelf({ avatarUrl: null });
      toast.success('Quitaste tu foto');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return { busy, change, remove };
}
