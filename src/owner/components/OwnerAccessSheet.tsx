import { KeyRound, LogIn, ShieldCheck } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { space, useTheme } from '@/shared/theme/theme';
import { AppText, BottomSheet, Button, Icon, NoticeBanner, TextField, toast } from '@/shared/ui';
import { OwnerApiError } from '../lib/ownerApi';
import { useOwnerStore } from '../store/ownerStore';

type Step = 'code' | 'login';

/**
 * Acceso de cuenta global (ícono de corona del menú), en 2 pasos:
 *  1. Código de acceso que da la consola al crear la cuenta (registra este celular una vez).
 *  2. Usuario y contraseña. En un celular ya registrado se salta el paso 1.
 * Los textos no mencionan para qué es: a un jugador curioso no le dice nada.
 */
export function OwnerAccessSheet({
  visible,
  onClose,
  onSignedIn,
}: {
  visible: boolean;
  onClose: () => void;
  onSignedIn: () => void;
}) {
  const theme = useTheme();
  const deviceKey = useOwnerStore(s => s.deviceKey);
  const [step, setStep] = useState<Step>('code');
  const [code, setCode] = useState('');
  const [ticket, setTicket] = useState<string | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setStep(useOwnerStore.getState().deviceKey ? 'login' : 'code');
    setCode('');
    setTicket(null);
    setPassword('');
    setError(null);
  }, [visible]);

  const submitCode = async () => {
    if (busy || code.replace(/[^A-Za-z0-9]/g, '').length < 6) return;
    setBusy(true);
    setError(null);
    try {
      setTicket(await useOwnerStore.getState().checkCode(code));
      setStep('login');
    } catch (err) {
      setError(err instanceof OwnerApiError ? err.message : 'No se pudo verificar el código');
    } finally {
      setBusy(false);
    }
  };

  const submitLogin = async () => {
    if (busy || !username.trim() || !password) return;
    setBusy(true);
    setError(null);
    try {
      const account = await useOwnerStore.getState().login({ ticket: ticket ?? undefined, username, password });
      onClose();
      toast.success(`Hola, ${account.displayName}. Ya puedes jugar y regalar en cualquier sala.`, 5000);
      // Con corona se abre el panel; sin corona, solo queda la sesión para jugar.
      if (account.isOwner) onSignedIn();
    } catch (err) {
      if (err instanceof OwnerApiError && err.code === 'TICKET_EXPIRED') {
        setStep('code');
        setTicket(null);
      }
      if (err instanceof OwnerApiError && err.code === 'DEVICE_REVOKED') {
        useOwnerStore.getState().forgetDevice();
        setStep('code');
      }
      setError(err instanceof OwnerApiError ? err.message : 'No se pudo entrar');
      setPassword('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={step === 'code' ? 'Código de acceso' : 'Ingresar'}
      subtitle={step === 'code' ? 'Escribe el código que te entregaron' : 'Usuario y contraseña de tu cuenta'}
      leading={<Icon icon={step === 'code' ? KeyRound : ShieldCheck} size={20} color={theme.goldLight} />}
    >
      <View style={styles.body}>
        {step === 'code' ? (
          <>
            <TextField
              label="Código"
              value={code}
              onChangeText={v => {
                setCode(v.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 12));
                setError(null);
              }}
              autoCapitalize="characters"
              autoCorrect={false}
              autoComplete="off"
              placeholder="XXXX-XXXX"
              style={styles.code}
              onSubmitEditing={() => void submitCode()}
              autoFocus
            />
            {error ? <NoticeBanner tone="red" text={error} /> : null}
            <Button title={busy ? 'Verificando…' : 'Continuar'} loading={busy} disabled={code.length < 6} onPress={() => void submitCode()} />
          </>
        ) : (
          <>
            <TextField
              label="Usuario"
              value={username}
              onChangeText={v => {
                setUsername(v.toLowerCase().replace(/\s/g, ''));
                setError(null);
              }}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="username"
              autoFocus
            />
            <TextField
              label="Contraseña"
              value={password}
              onChangeText={v => {
                setPassword(v);
                setError(null);
              }}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="password"
              onSubmitEditing={() => void submitLogin()}
            />
            {error ? <NoticeBanner tone="red" text={error} /> : null}
            <Button
              title={busy ? 'Entrando…' : 'Entrar'}
              icon={LogIn}
              loading={busy}
              disabled={!username.trim() || !password}
              onPress={() => void submitLogin()}
            />
            {deviceKey && !ticket ? null : (
              <AppText variant="caption" tone="faint" align="center">
                Este celular quedará registrado: la próxima vez no te pediremos el código.
              </AppText>
            )}
          </>
        )}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: { gap: space.md, paddingBottom: space.md },
  code: { letterSpacing: 3, fontFamily: 'monospace' },
});
