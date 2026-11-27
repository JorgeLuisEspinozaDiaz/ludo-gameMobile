import { create } from 'zustand';
import { PREF_KEYS, preferences } from '@/shared/storage/preferences';

/**
 * Bienvenida del primer arranque. Mientras no esté `done`, el feed no entra a ninguna sala
 * (no se conecta video ni audio detrás de la presentación).
 */
interface WelcomeState {
  status: 'checking' | 'show' | 'done';
  load(): Promise<void>;
  finish(): void;
}

export const useWelcomeStore = create<WelcomeState>(set => ({
  status: 'checking',
  async load() {
    const seen = await preferences.get(PREF_KEYS.welcomeSeen);
    set({ status: seen ? 'done' : 'show' });
  },
  finish() {
    void preferences.set(PREF_KEYS.welcomeSeen, '1');
    set({ status: 'done' });
  },
}));
