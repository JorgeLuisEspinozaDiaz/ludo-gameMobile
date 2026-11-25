import type { ReactNode } from 'react';
import { View } from 'react-native';
import { space, useTheme } from '@/shared/theme/theme';
import { AppText, Icon, type LucideIcon } from '../atoms';

/** Molécula de título de sección con ícono y acción a la derecha. */
export function SectionHeader({
  title,
  icon,
  right,
}: {
  title: string;
  icon?: LucideIcon;
  right?: ReactNode;
}) {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
      {icon ? <Icon icon={icon} size={14} color={theme.muted} /> : null}
      <AppText variant="label" tone="muted" style={{ flex: 1 }}>
        {title.toUpperCase()}
      </AppText>
      {right}
    </View>
  );
}
