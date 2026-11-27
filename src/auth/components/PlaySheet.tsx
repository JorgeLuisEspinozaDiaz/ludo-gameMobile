import { Clock, KeyRound, Send, ShieldCheck, UserPlus } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ApiError, errorMessage, http } from '@/shared/api/httpClient';
import { emit } from '@/shared/realtime/socketClient';
import { radius, space, useTheme } from '@/shared/theme/theme';
import type { Session } from '@/shared/types/api';
import {
  AppText,
  BottomSheet,
  Button,
  Dialog,
  Icon,
  NoticeBanner,
  TextField,
  toast,
} from '@/shared/ui';
import {
  nameSuggestions,
  sendAccessRequest,
} from '../lib/accessRequests';
import { useSessionStore } from '../store/sessionStore';
import { PinCodeInput } from './PinCodeInput';

type Step = 'pin' | 'request' | 'sent' | 'pending';

/**
 * "Jugar" en una sala donde este celular aún no tiene cuenta:
 *  1. Ingresa tu PIN (el que te dio el organizador).
 *  2. ¿No tienes PIN? → Solicita acceso: nombre, celular y un mensaje.
 *  3. Al aprobarse, la app entra sola (socket o al volver a abrirla) y guarda la sesión.
 * La sala queda fija al abrir la hoja: si el jugador desliza, nada se guarda en otra sala.
 */
export function PlaySheet({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const theme = useTheme();
  const activeKey = useSessionStore(s => s.tenantKey);
  const roomName = useSessionStore(s => s.tenant?.name ?? 'la sala');
  const pending = useSessionStore(s => s.pendingRequest);
  const [tenant, setTenant] = useState<string | null>(activeKey);
  const [step, setStep] = useState<Step>('pin');
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [takeover, setTakeover] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [taken, setTaken] = useState<string[] | null>(null);

  // Cada vez que se abre: la sala visible y el paso según si ya pidió acceso.
  useEffect(() => {
    if (!visible) return;
    setTenant(useSessionStore.getState().tenantKey);
    setStep(useSessionStore.getState().pendingRequest ? 'pending' : 'pin');
    setPin('');
    setError(null);
    setTaken(null);
  }, [visible]);

  const loginWithPin = async (force = false) => {
    if (!tenant || pin.length !== 6 || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await http.post<{ token: string; session: Session }>(
        '/auth/pin-login',
        {
          pin,
          referralCode: useSessionStore.getState().referralCode ?? undefined,
          ...(force ? { takeover: true } : {}),
        },
        { tenant, token: null },
      );
      await useSessionStore
        .getState()
        .loginFor(tenant, res.token, res.session);
      useSessionStore.getState().setReferralCode(null);
      toast.success(`¡Bienvenido, ${res.session.displayName}!`);
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.code === 'SESSION_ACTIVE') {
        setTakeover(true);
      } else {
        setError(errorMessage(err));
        setPin('');
      }
    } finally {
      setBusy(false);
    }
  };

  const cleanName = name.replace(/\s+/g, ' ').trim();
  const validRequest =
    cleanName.length >= 2 && cleanName.length <= 40 && /^\d{9}$/.test(phone);

  const sendRequest = async () => {
    if (!tenant || !validRequest || busy) return;
    setBusy(true);
    setError(null);
    try {
      // Mismo nombre que otro jugador de la sala: se ofrecen variantes libres.
      const check = await nameSuggestions(tenant, cleanName);
      if (check.exists && check.suggestions.length && !taken?.includes(cleanName)) {
        setTaken(check.suggestions);
        return;
      }
      const stored = await sendAccessRequest(tenant, {
        displayName: cleanName,
        phone,
        message,
        referralCode: useSessionStore.getState().referralCode,
      });
      useSessionStore.getState().setPendingRequest(tenant, stored);
      // Si la sala sigue abierta, la respuesta del organizador llega al instante.
      if (useSessionStore.getState().tenantKey === tenant)
        emit('access:watch', { id: stored.id, token: stored.token });
      setStep('sent');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const checkNow = async () => {
    if (!tenant || busy) return;
    setBusy(true);
    const res = await useSessionStore
      .getState()
      .checkAccessRequest(tenant)
      .finally(() => setBusy(false));
    if (!res || res.status === 'PENDING')
      toast.info('Tu solicitud sigue en revisión. Te avisaremos aquí.');
    else onClose();
  };

  const title =
    step === 'request'
      ? 'Solicita tu acceso'
      : step === 'sent' || step === 'pending'
      ? 'Solicitud enviada'
      : 'Ingresa tu PIN';

  return (
    <>
      <BottomSheet
        visible={visible}
        onClose={onClose}
        title={title}
        subtitle={roomName}
        leading={
          <Icon
            icon={step === 'request' ? UserPlus : step === 'pin' ? KeyRound : Clock}
            size={20}
            color={theme.goldLight}
          />
        }
      >
        <View style={styles.body}>
          {step === 'pin' ? (
            <>
              <AppText variant="caption" tone="muted">
                Escribe el PIN de 6 dígitos que te dio el organizador de{' '}
                {roomName}. Toca las casillas si no ves el teclado.
              </AppText>
              <PinCodeInput
                value={pin}
                onChange={v => {
                  setPin(v);
                  setError(null);
                }}
                onSubmit={() => void loginWithPin()}
              />
              {error ? <NoticeBanner tone="red" text={error} /> : null}
              <Button
                title={busy ? 'Un momento…' : 'Entrar a jugar'}
                loading={busy}
                disabled={pin.length !== 6}
                onPress={() => void loginWithPin()}
              />
              <View style={styles.divider}>
                <AppText variant="caption" tone="muted" align="center">
                  ¿No tienes PIN?
                </AppText>
                <Button
                  title="Solicita acceso"
                  variant="ghost"
                  icon={UserPlus}
                  onPress={() => {
                    setError(null);
                    setStep('request');
                  }}
                />
              </View>
            </>
          ) : step === 'request' ? (
            <>
              <AppText variant="caption" tone="muted">
                El organizador revisará tu solicitud. Cuando la apruebe, entrarás
                solo, sin escribir nada más.
              </AppText>
              <TextField
                label="Tu nombre"
                value={name}
                onChangeText={v => {
                  setName(v);
                  setTaken(null);
                }}
                maxLength={40}
                autoCapitalize="words"
                placeholder="Como quieres aparecer en la sala"
              />
              {taken ? (
                <View style={styles.suggestions}>
                  <AppText variant="caption" tone="gold">
                    Ese nombre ya está en la sala. Elige uno:
                  </AppText>
                  <View style={styles.chips}>
                    {taken.map(s => (
                      <Pressable
                        key={s}
                        onPress={() => {
                          setName(s);
                          setTaken([...taken, s]);
                        }}
                        style={[styles.chip, { borderColor: theme.goldLight }]}
                        accessibilityRole="button"
                      >
                        <AppText variant="bodyStrong" color={theme.goldLight}>
                          {s}
                        </AppText>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ) : null}
              <TextField
                label="Tu celular (WhatsApp)"
                value={phone}
                onChangeText={v => setPhone(v.replace(/\D/g, '').slice(0, 9))}
                keyboardType="number-pad"
                maxLength={9}
                placeholder="9 dígitos"
                error={phone.length > 0 && phone.length < 9 ? 'Deben ser 9 dígitos' : undefined}
              />
              <TextField
                label="Mensaje para el organizador (opcional)"
                value={message}
                onChangeText={setMessage}
                maxLength={200}
                multiline
                placeholder="Ej.: Soy amiga de Rosa, quiero jugar hoy"
              />
              {error ? <NoticeBanner tone="red" text={error} /> : null}
              <Button
                title={busy ? 'Enviando…' : 'Enviar solicitud'}
                icon={Send}
                loading={busy}
                disabled={!validRequest}
                onPress={() => void sendRequest()}
              />
              <Button
                title="Ya tengo mi PIN"
                variant="ghost"
                onPress={() => setStep('pin')}
              />
            </>
          ) : (
            <>
              <View style={[styles.sent, { backgroundColor: theme.deep }]}>
                <Icon icon={ShieldCheck} size={28} color={theme.goldLight} />
                <AppText variant="bodyStrong" align="center">
                  {step === 'sent'
                    ? '¡Listo! Tu solicitud llegó al organizador.'
                    : `Tu solicitud${pending ? ` como «${pending.displayName}»` : ''} está en revisión.`}
                </AppText>
                <AppText variant="caption" tone="muted" align="center">
                  Cuando la apruebe entrarás solo a {roomName}, aunque cierres la
                  app. No hace falta volver a pedirla.
                </AppText>
              </View>
              {step === 'pending' ? (
                <Button
                  title={busy ? 'Revisando…' : 'Revisar ahora'}
                  loading={busy}
                  onPress={() => void checkNow()}
                />
              ) : (
                <Button title="Entendido" onPress={onClose} />
              )}
              <Button
                title="Ya tengo mi PIN"
                variant="ghost"
                onPress={() => setStep('pin')}
              />
            </>
          )}
        </View>
      </BottomSheet>
      <Dialog
        visible={takeover}
        onClose={() => setTakeover(false)}
        title="Tu cuenta está abierta en otro dispositivo"
        message="Si continúas, se cerrará allá (en la web o en otro celular) y seguirás jugando aquí."
        confirmLabel="Usarla aquí"
        onConfirm={() => {
          setTakeover(false);
          void loginWithPin(true);
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  body: { gap: space.md, paddingBottom: space.md },
  divider: { gap: space.xs, marginTop: space.sm },
  suggestions: { gap: space.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  chip: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
  },
  sent: {
    borderRadius: radius.lg,
    padding: space.lg,
    alignItems: 'center',
    gap: space.sm,
  },
});
