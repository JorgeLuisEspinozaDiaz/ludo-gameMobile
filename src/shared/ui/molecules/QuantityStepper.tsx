import { Minus, Plus } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { radius, useTheme } from '@/shared/theme/theme';
import { AppText, IconButton } from '../atoms';

/** Molécula − cantidad + (comprar, liberar, regalar casillas). */
export function QuantityStepper({
  value,
  min = 1,
  max,
  onChange,
  disabled,
}: {
  value: number;
  min?: number;
  max: number;
  onChange: (n: number) => void;
  disabled?: boolean;
}) {
  const theme = useTheme();
  return (
    <View style={styles.row}>
      <IconButton
        icon={Minus}
        label="Menos"
        size={46}
        background="rgba(255,255,255,0.1)"
        disabled={disabled || value <= min}
        onPress={() => onChange(Math.max(min, value - 1))}
      />
      <View
        style={[
          styles.value,
          { borderColor: theme.line, backgroundColor: theme.deep },
        ]}
      >
        {/* La clave cambia con el número: cada cambio "rebota". */}
        <Animated.View key={value} entering={ZoomIn.springify().damping(12)}>
          <AppText variant="title" tabular style={{ fontSize: 26 }}>
            {value}
          </AppText>
        </Animated.View>
      </View>
      <IconButton
        icon={Plus}
        label="Más"
        size={46}
        background="rgba(255,255,255,0.1)"
        disabled={disabled || value >= max}
        onPress={() => onChange(Math.min(max, value + 1))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  value: {
    minWidth: 84,
    height: 52,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
});
