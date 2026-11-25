import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { metaOf } from '@/shared/lib/ludo';

/** Átomo "gema": el color de una casilla (o bolilla del Bingo) con volumen, como .gem en la web. */
export function Gem({
  color,
  size = 36,
  children,
  style,
}: {
  color: string;
  size?: number;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const m = metaOf(color);
  return (
    <LinearGradient
      colors={[m.light, m.hex, m.dark]}
      start={{ x: 0.2, y: 0 }}
      end={{ x: 0.8, y: 1 }}
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
    >
      {children}
    </LinearGradient>
  );
}
