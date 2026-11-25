import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { radius, space } from '@/shared/theme/theme';
import { AppText } from '../atoms';

/** Molécula: etiqueta + valor (+ ayuda). Para saldos, puntos, puestos. */
export function StatTile({
  label,
  value,
  hint,
  color = '#fff',
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  color?: string;
}) {
  return (
    <View style={styles.tile}>
      <AppText variant="micro" tone="muted" numberOfLines={1}>
        {label.toUpperCase()}
      </AppText>
      {typeof value === 'string' || typeof value === 'number' ? (
        <AppText variant="subtitle" color={color} tabular numberOfLines={1}>
          {value}
        </AppText>
      ) : (
        value
      )}
      {hint ? (
        <AppText variant="micro" tone="faint" numberOfLines={1}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    borderRadius: radius.md,
    backgroundColor: 'rgba(0,0,0,0.28)',
    paddingVertical: space.sm,
    paddingHorizontal: space.xs,
  },
});
