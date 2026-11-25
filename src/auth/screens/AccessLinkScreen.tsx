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
import { useSessionStore } from '../store/sessionStore';

export type AccessLinkParams = {
  sala?: string;
  u?: string;
  pin?: string;
  ref?: string;
};

const confirmSwitch = (current: string, next: string) =>
  new Promise<boolean>(resolve =>
    Alert.alert(
      'Cambiar de cuenta',
      `En este celular está abierta la cuenta de ${current}.\n\n¿Cambiar a la cuenta «${next}»?`,
      [
        { text: 'No', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Sí, cambiar', onPress: () => resolve(true) },
      ],
    ),
  );

/**
 * Enlace personal del jugador, igual que la web: /jugar?u=usuario&pin=123456 (WhatsApp del
 * organizador). Llega como https://<sala>.remcode.pe/jugar?… o ludolive://jugar?sala=…&u=…&pin=…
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
        store.setAuthNotice(`Este enlace es de otra sala (${fromLink}).`);
        return done();
      }
      if (!sala || !isValidTenantKey(sala)) return done();
      if (store.tenantKey !== sala || !store.tenant) {
        const err = await store.selectTenant(sala);
        if (err) {
          useSessionStore.getState().setAuthNotice(err);
          return done();
        }
      }
      if (params.ref) useSessionStore.getState().setReferralCode(params.ref);

      const username = params.u?.trim().toLowerCase();
      const pin = params.pin?.trim();
      if (!username || !pin || !/^\d{6}$/.test(pin)) return done();

      const current = useSessionStore.getState().session;
      if (current?.username === username) return done();
      if (current) {
        if (!(await confirmSwitch(current.displayName, username)))
          return done();
        await useSessionStore.getState().logout();
      }
      try {
        setStatus('Validando tu enlace…');
        const res = await http.post<{ token: string; session: Session }>(
          '/auth/pin-login',
          {
            username,
            pin,
            referralCode: useSessionStore.getState().referralCode ?? undefined,
          },
        );
        await useSessionStore.getState().login(res.token, res.session);
        useSessionStore.getState().setReferralCode(null);
        toast.success(`¡Bienvenido, ${res.session.displayName}!`);
      } catch (err) {
        useSessionStore
          .getState()
          .setAuthNotice(
            err instanceof ApiError && err.code === 'SESSION_ACTIVE'
              ? err.message
              : `No se pudo entrar con el enlace: ${errorMessage(err)}`,
          );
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
