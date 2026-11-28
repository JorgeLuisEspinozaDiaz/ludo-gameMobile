import { KeyRound, ShieldCheck } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { PinCodeInput } from '@/auth/components/PinCodeInput';
import { ApiError, errorMessage, http } from '@/shared/api/httpClient';
import { space, useTheme } from '@/shared/theme/theme';
import {
  AppText,
  BottomSheet,
  Button,
  Icon,
  NoticeBanner,
  toast,
} from '@/shared/ui';

type Step = 'current' | 'new' | 'repeat';

const STEPS: Record<Step, { title: string; hint: string }> = {
  current: {
    title: 'Tu PIN actual',
    hint: 'Escribe el PIN de 6 dígitos con el que entras a esta sala.',
  },
  new: {
    title: 'Tu PIN nuevo',
    hint: 'Elige 6 dígitos que recuerdes. Evita 123456, 111111 o tu fecha.',
  },
  repeat: {
    title: 'Repite el PIN nuevo',
    hint: 'Escríbelo otra vez para confirmar.',
  },
};
const ORDER: Step[] = ['current', 'new', 'repeat'];

/**
 * Cambiar mi PIN (menú del jugador), paso a paso: PIN actual → PIN nuevo → repetirlo.
 * Cada paso avanza solo al completar los 6 dígitos. El servidor valida el actual (los fallos
 * cuentan para el bloqueo), que el nuevo no sea fácil ni el de otro jugador de la sala.
 */
export function ChangePinSheet({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const theme = useTheme();
  const [step, setStep] = useState<Step>('current');
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setStep('current');
    setCurrent('');
    setNext('');
    setRepeat('');
    setError(null);
    setSaving(false);
  };
  const close = () => {
    reset();
    onClose();
  };

  const save = async (confirm: string) => {
    if (confirm !== next) {
      setError('Los PIN no coinciden. Escribe el nuevo otra vez.');
      setNext('');
      setRepeat('');
      setStep('new');
      return;
    }
    setSaving(true);
    try {
      await http.patch('/profile/pin', { currentPin: current, newPin: next });
      toast.success('Tu PIN se cambió. Úsalo la próxima vez que entres.');
      close();
    } catch (err) {
      setSaving(false);
      const code = err instanceof ApiError ? err.code : undefined;
      setError(errorMessage(err));
      if (code === 'PIN_CURRENT_WRONG' || code === 'PIN_LOCKED') {
        setCurrent('');
        setNext('');
        setRepeat('');
        setStep('current');
      } else if (
        code === 'PIN_WEAK' ||
        code === 'PIN_TAKEN' ||
        code === 'PIN_SAME'
      ) {
        setNext('');
        setRepeat('');
        setStep('new');
      }
      // Sin red u otro error: se queda en el último paso con "Guardar PIN" para reintentar.
    }
  };

  const value = step === 'current' ? current : step === 'new' ? next : repeat;
  const onChange = (v: string) => {
    setError(null);
    if (step === 'current') setCurrent(v);
    else if (step === 'new') setNext(v);
    else setRepeat(v);
    if (v.length < 6) return;
    if (step === 'current') setStep('new');
    else if (step === 'new') setStep('repeat');
    else void save(v);
  };

  const index = ORDER.indexOf(step);

  return (
    <BottomSheet
      visible={visible}
      onClose={close}
      title="Cambiar mi PIN"
      subtitle="Para entrar a esta sala desde cualquier celular"
      leading={<Icon icon={KeyRound} size={20} color={theme.goldLight} />}
    >
      <View style={styles.body}>
        <View style={styles.dots}>
          {ORDER.map((s, i) => (
            <View
              key={s}
              style={[
                styles.dot,
                {
                  backgroundColor: i <= index ? theme.goldLight : theme.line,
                  width: i === index ? 22 : 8,
                },
              ]}
            />
          ))}
        </View>
        <Animated.View
          key={step}
          entering={FadeIn.duration(180)}
          style={styles.step}
        >
          <AppText variant="subtitle" align="center">
            {STEPS[step].title}
          </AppText>
          <AppText variant="caption" tone="muted" align="center">
            {STEPS[step].hint}
          </AppText>
          <PinCodeInput
            value={value}
            onChange={onChange}
            focusDelayMs={step === 'current' ? 350 : 60}
          />
        </Animated.View>
        {error ? <NoticeBanner tone="red" text={error} /> : null}
        {step === 'repeat' && repeat.length === 6 && !saving && error ? (
          <Button
            title="Guardar PIN"
            icon={ShieldCheck}
            onPress={() => void save(repeat)}
          />
        ) : null}
        {saving ? (
          <AppText variant="caption" tone="muted" align="center">
            Guardando tu PIN…
          </AppText>
        ) : null}
        <AppText variant="micro" tone="muted" align="center">
          Tu sesión sigue abierta. El enlace de acceso que te mandó el
          organizador deja de servir con el PIN nuevo.
        </AppText>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: { gap: space.md, paddingBottom: space.sm },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginTop: space.xs,
  },
  dot: { height: 8, borderRadius: 4 },
  step: { gap: space.sm, alignItems: 'stretch' },
});
