import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { radius, space, useTheme } from '@/shared/theme/theme';

/** Átomo contenedor (tarjeta "cristal" de la web). `tint`: borde y fondo de un color. */
export function Surface({
  children,
  style,
  tint,
  padded = true,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  tint?: string;
  padded?: boolean;
}) {
  const theme = useTheme();
  return (
    <View
      style={[
        {
          borderRadius: radius.lg,
          borderWidth: 1,
          borderColor: tint ? `${tint}66` : theme.line,
          backgroundColor: tint ? `${tint}1f` : 'rgba(255,255,255,0.04)',
          padding: padded ? space.md : 0,
          overflow: 'hidden',
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
