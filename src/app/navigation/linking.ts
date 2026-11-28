import type { LinkingOptions } from '@react-navigation/native';
import { Linking } from 'react-native';
import { BASE_DOMAIN } from '@/shared/config/app.config';
import type { RootStackParamList } from './types';

/**
 * Enlaces que abren la app:
 *  - https://<sala>.remcode.pe/jugar?u=…&pin=…  (el enlace personal de la web)
 *  - ludolive://jugar?sala=<sala>&u=…&pin=…
 *  - ludolive://sala/<sala>  (aviso push del en vivo, "Abrir la app" de la web): el feed salta a esa sala
 * La sala viaja en el host del enlace web: se reescribe como parámetro `sala` antes de navegar.
 */
export function rewriteIncomingUrl(url: string | null): string | null {
  if (!url) return url;
  const match = url.match(
    /^https?:\/\/([a-z0-9-]+)\.([^/?#]+)(\/[^?#]*)?(\?[^#]*)?/i,
  );
  if (!match || match[2]!.toLowerCase() !== BASE_DOMAIN) return url;
  const [, sala, , path = '/jugar', query = ''] = match;
  // Sin URLSearchParams (el de React Native no implementa todos los métodos).
  const rest = query
    .replace(/^\?/, '')
    .split('&')
    .filter(p => p && !p.startsWith('sala='));
  rest.push(`sala=${encodeURIComponent(sala!.toLowerCase())}`);
  return `ludolive:/${path.startsWith('/') ? path : `/${path}`}?${rest.join(
    '&',
  )}`;
}

export const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ['ludolive://'],
  config: {
    screens: {
      AccessLink: 'jugar',
      SalaLink: 'sala/:sala',
      // Aviso push de recarga o retiro (solo abre si hay sesión de dueño).
      Owner: 'dueno',
    },
  },
  async getInitialURL() {
    return rewriteIncomingUrl((await Linking.getInitialURL()) ?? null);
  },
  subscribe(listener) {
    const sub = Linking.addEventListener('url', ({ url }) => {
      const next = rewriteIncomingUrl(url);
      if (next) listener(next);
    });
    return () => sub.remove();
  },
};
