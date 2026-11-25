import {
  Text,
  type StyleProp,
  type TextProps,
  type TextStyle,
} from 'react-native';
import {
  typography,
  useTheme,
  type TypographyVariant,
} from '@/shared/theme/theme';

export interface AppTextProps extends TextProps {
  variant?: TypographyVariant;
  color?: string;
  /** Atajo de color: texto secundario o tenue. */
  tone?: 'default' | 'muted' | 'faint' | 'gold' | 'green' | 'red';
  align?: TextStyle['textAlign'];
  /** Números alineados (saldos, puntos). */
  tabular?: boolean;
  style?: StyleProp<TextStyle>;
}

/** Átomo de texto: toda la tipografía de la app pasa por aquí. */
export function AppText({
  variant = 'body',
  color,
  tone = 'default',
  align,
  tabular,
  style,
  ...rest
}: AppTextProps) {
  const theme = useTheme();
  const toneColor = {
    default: theme.text,
    muted: theme.muted,
    faint: theme.faint,
    gold: theme.goldLight,
    green: theme.green,
    red: theme.red,
  }[tone];
  return (
    <Text
      {...rest}
      style={[
        typography[variant] as TextStyle,
        { color: color ?? toneColor, textAlign: align },
        tabular && { fontVariant: ['tabular-nums'] },
        style,
      ]}
    />
  );
}
