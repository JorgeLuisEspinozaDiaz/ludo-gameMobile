import { StyleSheet, View } from 'react-native';
import { radius } from '@/shared/theme/theme';
import { AppText } from './AppText';
import { Icon, type LucideIcon } from './Icon';

/** Átomo "pill": estado, contador o etiqueta corta. */
export function Badge({
  text,
  color,
  background,
  icon,
}: {
  text: string;
  color: string;
  background: string;
  icon?: LucideIcon;
}) {
  return (
    <View style={[styles.pill, { backgroundColor: background }]}>
      {icon ? <Icon icon={icon} size={11} color={color} /> : null}
      <AppText
        variant="label"
        color={color}
        numberOfLines={1}
        style={styles.text}
      >
        {text}
      </AppText>
    </View>
  );
}

/** Puntito de color (último ganador, en línea…). */
export function Dot({
  color,
  size = 10,
  ring = 'rgba(0,0,0,0.6)',
}: {
  color: string;
  size?: number;
  ring?: string;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
        borderWidth: 2,
        borderColor: ring,
      }}
    />
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  text: { letterSpacing: 0 },
});
