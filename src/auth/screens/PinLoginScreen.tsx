import { ArrowLeftRight, ShieldCheck } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { FIXED_TENANT } from '@/shared/config/app.config';
import { space, useTheme } from '@/shared/theme/theme';
import { AppText, AuthTemplate, Button, Icon, NoticeBanner } from '@/shared/ui';
import { PinCodeInput } from '../components/PinCodeInput';
import { RoomBrand } from '../components/RoomBrand';
import { usePinLogin } from '../hooks/usePinLogin';
import { useSessionStore } from '../store/sessionStore';

/** Ingreso del jugador con PIN de 6 dígitos (LoginPage "play" de la web). */
export function PinLoginScreen() {
  const theme = useTheme();
  const tenantKey = useSessionStore(s => s.tenantKey);
  const notice = useSessionStore(s => s.authNotice);
  const leaveTenant = useSessionStore(s => s.leaveTenant);
  const [pin, setPin] = useState('');
  const login = usePinLogin();

  const submit = () => {
    if (pin.length !== 6 || login.isPending) return;
    useSessionStore.getState().setAuthNotice(null);
    login.mutate({ pin }, { onError: () => setPin('') });
  };

  return (
    <AuthTemplate
      hero={
        <RoomBrand subtitle="Rondas en vivo, casillas y premios al instante" />
      }
      footer={
        !FIXED_TENANT ? (
          <Pressable
            onPress={() => void leaveTenant()}
            style={{
              flexDirection: 'row',
              gap: space.xs,
              alignItems: 'center',
              padding: space.sm,
            }}
            accessibilityRole="button"
          >
            <Icon icon={ArrowLeftRight} size={14} color="#7dd3fc" />
            <AppText variant="bodyStrong" color="#7dd3fc">
              Cambiar de sala ({tenantKey})
            </AppText>
          </Pressable>
        ) : undefined
      }
    >
      {notice ? <NoticeBanner text={notice} /> : null}
      <AppText variant="title">Entra al en vivo</AppText>
      <AppText variant="caption" tone="muted">
        Ingresa el PIN de 6 dígitos que te dio el organizador.
      </AppText>
      <PinCodeInput
        value={pin}
        onChange={v => {
          setPin(v);
          login.reset();
        }}
        onSubmit={submit}
      />
      {login.error ? (
        <NoticeBanner tone="red" text={login.error.message} />
      ) : null}
      <Button
        title={login.isPending ? 'Un momento…' : 'Entrar al en vivo'}
        loading={login.isPending}
        disabled={pin.length !== 6}
        onPress={submit}
      />
      <View
        style={{
          flexDirection: 'row',
          gap: space.xs,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon icon={ShieldCheck} size={12} color={theme.faint} />
        <AppText variant="caption" tone="faint" align="center">
          Tu sesión solo puede estar abierta en un dispositivo a la vez (web o
          app).
        </AppText>
      </View>
    </AuthTemplate>
  );
}
