import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { mix, radius, space, useTheme, type Theme } from '@/shared/theme/theme';
import { AppText } from './AppText';
import { Icon, type LucideIcon } from './Icon';

export type ButtonVariant =
  | 'gold'
  | 'primary'
  | 'success'
  | 'danger'
  | 'violet'
  | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function palette(
  theme: Theme,
  variant: ButtonVariant,
): { colors: [string, string]; text: string; border?: string } {
  switch (variant) {
    case 'gold':
      return { colors: [theme.goldLight, theme.gold], text: theme.onAccent };
    case 'primary':
      return { colors: [theme.neon, theme.blue], text: theme.onPrimary };
    case 'success':
      return {
        colors: [mix(theme.green, '#ffffff', 0.15), theme.green],
        text: '#06281b',
      };
    case 'danger':
      return { colors: ['#ff5f86', theme.red], text: '#ffffff' };
    case 'violet':
      return { colors: ['#a78bfa', '#7c3aed'], text: '#ffffff' };
    default:
      return {
        colors: ['rgba(255,255,255,0.06)', 'rgba(255,255,255,0.06)'],
        text: theme.text,
        border: 'rgba(255,255,255,0.2)',
      };
  }
}

export interface ButtonProps {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: LucideIcon;
  /** Contenido a la derecha del texto (contador, chevron…). */
  trailing?: ReactNode;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

/** Átomo de botón con degradado y rebote al presionar (Reanimated). */
export function Button({
  title,
  onPress,
  variant = 'gold',
  size = 'md',
  icon,
  trailing,
  loading,
  disabled,
  fullWidth = true,
  style,
  accessibilityLabel,
}: ButtonProps) {
  const theme = useTheme();
  const p = palette(theme, variant);
  const off = disabled || loading;
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  const height = size === 'sm' ? 36 : size === 'lg' ? 54 : 46;

  return (
    <AnimatedPressable
      onPress={off ? undefined : onPress}
      onPressIn={() =>
        (scale.value = withSpring(0.96, { damping: 15, stiffness: 400 }))
      }
      onPressOut={() =>
        (scale.value = withSpring(1, { damping: 12, stiffness: 300 }))
      }
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      style={[
        animated,
        {
          opacity: off ? 0.45 : 1,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
        },
        style,
      ]}
    >
      <LinearGradient
        colors={p.colors}
        style={[
          styles.base,
          { minHeight: height },
          p.border ? { borderWidth: 1, borderColor: p.border } : null,
        ]}
      >
        {loading ? (
          <ActivityIndicator color={p.text} size="small" />
        ) : icon ? (
          <Icon icon={icon} size={size === 'sm' ? 15 : 18} color={p.text} />
        ) : null}
        <AppText
          variant={size === 'sm' ? 'caption' : 'bodyStrong'}
          color={p.text}
          numberOfLines={1}
          style={styles.text}
        >
          {title}
        </AppText>
        {trailing ? <View>{trailing}</View> : null}
      </LinearGradient>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
  text: { fontWeight: '900', flexShrink: 1 },
});
