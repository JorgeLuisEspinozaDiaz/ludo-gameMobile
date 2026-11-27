import { useEffect, useRef, useState } from 'react';
import {
  Platform,
  StyleSheet,
  TextInput,
  View,
  type TextInputInstance,
} from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { radius, useTheme } from '@/shared/theme/theme';
import { AppText } from '@/shared/ui';

/**
 * PIN de 6 dígitos en casillas (cada dígito aparece con un "pop").
 *
 * El campo de texto real va ENCIMA de las casillas (transparente): cualquier toque cae en él,
 * así Android vuelve a abrir el teclado aunque el campo ya tenga el foco (antes, si el jugador
 * cerraba el teclado con Atrás, tocar las casillas no lo volvía a abrir). El foco inicial se
 * pide cuando la hoja terminó de subir: con `autoFocus` a veces el teclado no aparecía.
 */
export function PinCodeInput({
  value,
  onChange,
  onSubmit,
  length = 6,
  focusDelayMs = 350,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit?: () => void;
  length?: number;
  /** Espera antes de abrir el teclado (que termine la animación de la hoja). */
  focusDelayMs?: number;
}) {
  const theme = useTheme();
  const input = useRef<TextInputInstance>(null);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => input.current?.focus(), focusDelayMs);
    return () => clearTimeout(t);
  }, [focusDelayMs]);

  // PIN rechazado (se vacía): el teclado sigue listo para escribir de nuevo.
  const typed = useRef(false);
  useEffect(() => {
    if (value) typed.current = true;
    else if (typed.current && input.current && !input.current.isFocused())
      input.current.focus();
  }, [value]);

  return (
    <View style={styles.row}>
      {Array.from({ length }, (_, i) => {
        const current = focused && i === Math.min(value.length, length - 1);
        return (
          <View
            key={i}
            pointerEvents="none"
            style={[
              styles.box,
              {
                borderColor: current ? theme.goldLight : theme.line,
                backgroundColor: theme.deep,
              },
            ]}
          >
            {value[i] ? (
              <Animated.View entering={FadeIn.duration(120)}>
                <AppText variant="display" style={styles.dot}>
                  •
                </AppText>
              </Animated.View>
            ) : current ? (
              <View style={[styles.caret, { backgroundColor: theme.goldLight }]} />
            ) : null}
          </View>
        );
      })}
      <TextInput
        ref={input}
        value={value}
        onChangeText={v => onChange(v.replace(/\D/g, '').slice(0, length))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        keyboardType="number-pad"
        inputMode="numeric"
        returnKeyType="done"
        maxLength={length}
        onSubmitEditing={onSubmit}
        autoComplete="off"
        autoCorrect={false}
        importantForAutofill="no"
        contextMenuHidden
        caretHidden
        showSoftInputOnFocus
        selectionColor="transparent"
        underlineColorAndroid="transparent"
        accessibilityLabel={`PIN de ${length} dígitos`}
        style={styles.overlay}
        {...(Platform.OS === 'ios' ? { textContentType: 'oneTimeCode' as const } : {})}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6 },
  box: {
    flex: 1,
    aspectRatio: 0.85,
    borderRadius: radius.md,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: { fontSize: 30 },
  caret: { width: 2, height: 22, borderRadius: 1, opacity: 0.9 },
  // Transparente pero tocable: cubre todas las casillas.
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    color: 'transparent',
    backgroundColor: 'transparent',
    opacity: 0.02,
    fontSize: 1,
    padding: 0,
  },
});
