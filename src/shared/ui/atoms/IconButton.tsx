import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';
import { Icon, type LucideIcon } from './Icon';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface IconButtonProps {
  icon: LucideIcon;
  label: string;
  onPress?: () => void;
  size?: number;
  color?: string;
  background?: string;
  ring?: string;
  /** Relleno del ícono (p. ej. corazón lleno). */
  fill?: string;
  disabled?: boolean;
  /** Puntito o contador sobre el botón. */
  badge?: ReactNode;
}

/** Átomo de botón redondo con ícono; "pop" al tocar. */
export function IconButton({
  icon,
  label,
  onPress,
  size = 40,
  color = '#fff',
  background = 'rgba(0,0,0,0.38)',
  ring,
  fill,
  disabled,
  badge,
}: IconButtonProps) {
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  return (
    <AnimatedPressable
      onPress={
        disabled
          ? undefined
          : () => {
              scale.value = withSequence(
                withSpring(0.85, { stiffness: 600 }),
                withSpring(1, { damping: 8 }),
              );
              onPress?.();
            }
      }
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={[
        style,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: background,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: disabled ? 0.4 : 1,
        },
        ring ? { borderWidth: 2, borderColor: ring } : null,
      ]}
    >
      {fill ? (
        <FilledIcon icon={icon} size={size * 0.5} color={color} fill={fill} />
      ) : (
        <Icon icon={icon} size={size * 0.5} color={color} />
      )}
      {badge ? (
        <View style={{ position: 'absolute', top: -2, right: -2 }}>
          {badge}
        </View>
      ) : null}
    </AnimatedPressable>
  );
}

function FilledIcon({
  icon: Glyph,
  size,
  color,
  fill,
}: {
  icon: LucideIcon;
  size: number;
  color: string;
  fill: string;
}) {
  return <Glyph size={size} color={color} fill={fill} />;
}
