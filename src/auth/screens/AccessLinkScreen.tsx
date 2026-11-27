import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, View } from 'react-native';
import {
  FIXED_TENANT,
  isValidTenantKey,
  normalizeTenantInput,
} from '@/shared/config/app.config';
import { ApiError, errorMessage, http } from '@/shared/api/httpClient';
import { useTheme } from '@/shared/theme/theme';
import { AppText, toast } from '@/shared/ui';
import type { Session } from '@/shared/types/api';
import { useFeedStore } from '@/rooms-feed/store/feedStore';
import { readStoredSession, useSessionStore } from '../store/sessionStore';

export type AccessLinkParams = {
  sala?: string;
  u?: string;
  pin?: string;
  ref?: string;
};

const ask = (title: string, message: string, yes: string) =>
  new Promise<boolean>(resolve =>
    Alert.alert(title, message, [
      { text: 'No', style: 'cancel', onPress: () => resolve(false) },
      { text: yes, onPress: () => resolve(true) },
    ]),
  );

/**
 * Enlace personal del jugador, igual que la web: /jugar?u=usuario&pin=123456 (WhatsApp del
 * organizador). Llega como https://<sala>.remcode.pe/jugar?… o ludolive://jugar?sala=…&u=…&pin=…
 * Lleva el feed a esa sala y entra con esa cuenta (la sesión queda guardada en esa sala).
 */
export function AccessLinkScreen() {
  const theme = useTheme();
  const route =
    useRoute<RouteProp<{ AccessLink: AccessLinkParams }, 'AccessLink'>>();
  const navigation = useNavigation();
  const booting = useSessionStore(s => s.booting);
  const [status, setStatus] = useState('Entrando a la sala…');
  const started = useRef(false);

  useEffect(() => {
    if (booting || started.current) return;
    started.current = true;
    const params = route.params ?? {};
    const done = () =>
      navigation.canGoBack() ? navigation.goBack() : undefined;
    void (async () => {
      const store = useSessionStore.getState();
      const fromLink = normalizeTenantInput(params.sala ?? '');
      const sala = FIXED_TENANT ?? (fromLink || store.tenantKey);
      if (FIXED_TENANT && fromLink && fromLink !== FIXED_TENANT) {
        toast.error(`Este enlace es de otra sala (${fromLink}).`);
        return done();
      }
      if (!sala || !isValidTenantKey(sala)) return done();
      // El feed salta a esa sala (aunque no esté en el directorio).
      useFeedStore.getState().focusRoom(sala);
      if (params.ref) store.setReferralCode(params.ref);

      const username = params.u?.trim().toLowerCase();
      const pin = params.pin?.trim();
      if (!username || !pin || !/^\d{6}$/.test(pin)) return done();

      const current = await readStoredSession(sala);
      if (current?.session.username === username) return done();
      if (
        current &&
        !(await ask(
          'Cambiar de cuenta',
          `En esta sala está abierta la cuenta de ${current.session.displayName}.\n\n¿Cambiar a la cuenta «${username}»?`,
          'Sí, cambiar',
        ))
      )
        return done();

      const login = (takeover: boolean) =>
        http.post<{ token: string; session: Session }>(
          '/auth/pin-login',
          {
            username,
            pin,
            referralCode: useSessionStore.getState().referralCode ?? undefined,
            ...(takeover ? { takeover: true } : {}),
          },
          { tenant: sala, token: null },
        );
      try {
        setStatus('Validando tu enlace…');
        let res: { token: string; session: Session };
        try {
          res = await login(false);
        } catch (err) {
          if (!(err instanceof ApiError && err.code === 'SESSION_ACTIVE'))
            throw err;
          const go = await ask(
            'Tu cuenta está abierta en otro dispositivo',
            'Si continúas, se cerrará allá (web u otro celular) y seguirás jugando aquí.',
            'Usarla aquí',
          );
          if (!go) return done();
          res = await login(true);
        }
        // La cuenta anterior de esta sala libera su sesión única.
        if (current)
          void http
            .post('/auth/logout', undefined, { tenant: sala, token: current.token })
            .catch(() => undefined);
        await useSessionStore.getState().loginFor(sala, res.token, res.session);
        useSessionStore.getState().setReferralCode(null);
        toast.success(`¡Bienvenido, ${res.session.displayName}!`);
      } catch (err) {
        toast.error(`No se pudo entrar con el enlace: ${errorMessage(err)}`, 6000);
      }
      done();
    })();
  }, [booting, route.params, navigation]);

  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        backgroundColor: theme.night,
      }}
    >
      <ActivityIndicator color={theme.goldLight} />
      <AppText tone="muted">{status}</AppText>
    </View>
  );
}
