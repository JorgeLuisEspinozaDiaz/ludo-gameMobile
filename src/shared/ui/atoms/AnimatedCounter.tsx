import { useEffect } from 'react';
import { TextInput, type StyleProp, type TextStyle } from 'react-native';
import Animated, {
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

const AnimatedInput = Animated.createAnimatedComponent(TextInput);

/**
 * Número que sube/baja contando hasta el valor nuevo (saldo, puntos), en el hilo de UI.
 * `format` corre como worklet: solo puede usar operaciones simples (sin Intl).
 */
export function AnimatedCounter({
  value,
  style,
  format = 'int',
  duration = 900,
}: {
  value: number;
  style?: StyleProp<TextStyle>;
  /** int: 12,345 · compact: 1.2K / 3.4M (como TikTok) · soles: S/ 12.30 (de céntimos) · signedSoles: +S/ 12.30 */
  format?: 'int' | 'compact' | 'soles' | 'signedSoles';
  duration?: number;
}) {
  const shown = useSharedValue(value);
  useEffect(() => {
    shown.value = withTiming(value, { duration });
  }, [value, duration, shown]);

  const props = useAnimatedProps(() => {
    const v = Math.round(shown.value);
    const group = (n: number) => {
      'worklet';
      const s = Math.floor(Math.abs(n)).toString();
      let out = '';
      for (let i = 0; i < s.length; i++) {
        if (i > 0 && (s.length - i) % 3 === 0) out += ',';
        out += s[i];
      }
      return out;
    };
    let text: string;
    if (format === 'int') {
      text = (v < 0 ? '-' : '') + group(v);
    } else if (format === 'compact') {
      const a = Math.abs(v);
      const short = (n: number, digits: number) => {
        'worklet';
        const s = n.toFixed(digits);
        return s.endsWith('.0') ? s.slice(0, -2) : s;
      };
      const body =
        a < 1000
          ? String(a)
          : a < 1_000_000
          ? `${short(a / 1000, a < 10_000 ? 1 : 0)}K`
          : `${short(a / 1_000_000, 1)}M`;
      text = (v < 0 ? '-' : '') + body;
    } else {
      const abs = Math.abs(v);
      const cents = abs % 100;
      const body = `S/ ${group(Math.floor(abs / 100))}.${
        cents < 10 ? '0' : ''
      }${cents}`;
      text =
        format === 'signedSoles'
          ? v > 0
            ? `+${body}`
            : v < 0
            ? `-${body}`
            : body
          : body;
    }
    return { text, defaultValue: text } as never;
  });

  return (
    <AnimatedInput
      editable={false}
      underlineColorAndroid="transparent"
      style={[{ padding: 0, color: '#fff' }, style]}
      animatedProps={props}
    />
  );
}
