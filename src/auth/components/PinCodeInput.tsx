import { useRef } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type TextInputInstance,
} from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { radius, useTheme } from '@/shared/theme/theme';
import { AppText } from '@/shared/ui';

/** PIN de 6 dígitos en casillas (cada dígito aparece con un "pop"). */
export function PinCodeInput({
  value,
  onChange,
  onSubmit,
  length = 6,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit?: () => void;
  length?: number;
}) {
  const theme = useTheme();
  const input = useRef<TextInputInstance>(null);
  return (
    <Pressable
      onPress={() => input.current?.focus()}
      accessibilityLabel={`PIN de ${length} dígitos`}
      style={styles.row}
    >
      {Array.from({ length }, (_, i) => (
        <View
          key={i}
          style={[
            styles.box,
            {
              borderColor: i === value.length ? theme.goldLight : theme.line,
              backgroundColor: theme.deep,
            },
          ]}
        >
          {value[i] ? (
            <Animated.View entering={ZoomIn.springify().damping(12)}>
              <AppText variant="display" style={styles.dot}>
                •
              </AppText>
            </Animated.View>
          ) : null}
        </View>
      ))}
      <TextInput
        ref={input}
        value={value}
        onChangeText={v => onChange(v.replace(/\D/g, '').slice(0, length))}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="sms-otp"
        maxLength={length}
        autoFocus
        onSubmitEditing={onSubmit}
        caretHidden
        style={styles.hidden}
      />
    </Pressable>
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
  hidden: { position: 'absolute', opacity: 0, width: 1, height: 1 },
});
