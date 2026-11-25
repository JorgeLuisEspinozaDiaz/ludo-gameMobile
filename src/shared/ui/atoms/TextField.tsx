import type { Ref } from 'react';
import {
  StyleSheet,
  TextInput,
  View,
  type TextInputInstance,
  type TextInputProps,
} from 'react-native';
import { radius, space, useTheme } from '@/shared/theme/theme';
import { AppText } from './AppText';

export interface TextFieldProps extends TextInputProps {
  label?: string;
  error?: string | null;
  /** Texto fijo al final (p. ej. ".remcode.pe"). */
  suffix?: string;
  ref?: Ref<TextInputInstance>;
}

/** Átomo de campo de texto con etiqueta y error. */
/** React 19: `ref` llega como prop. */
export function TextField({
  label,
  error,
  suffix,
  style,
  ref,
  ...rest
}: TextFieldProps) {
  const theme = useTheme();
  return (
    <View style={{ gap: space.xs }}>
      {label ? (
        <AppText variant="caption" tone="muted">
          {label}
        </AppText>
      ) : null}
      <View
        style={[
          styles.box,
          {
            borderColor: error ? theme.red : theme.line,
            backgroundColor: theme.deep,
          },
        ]}
      >
        <TextInput
          ref={ref}
          placeholderTextColor={theme.faint}
          style={[styles.input, { color: '#fff' }, style]}
          {...rest}
        />
        {suffix ? (
          <AppText variant="caption" tone="faint" style={{ fontWeight: '700' }}>
            {suffix}
          </AppText>
        ) : null}
      </View>
      {error ? (
        <AppText variant="caption" tone="red">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
  },
  input: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    paddingVertical: space.md,
  },
});
