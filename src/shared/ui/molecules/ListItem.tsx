import { ChevronRight } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { space, useTheme } from '@/shared/theme/theme';
import { AppText, Icon } from '../atoms';

export interface ListItemProps {
  title: string;
  subtitle?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  onPress?: () => void;
  /** Muestra el chevron de navegación. */
  chevron?: boolean;
  highlight?: boolean;
}

/** Molécula de fila de lista: ícono/avatar, título, detalle y acción. */
export function ListItem({
  title,
  subtitle,
  leading,
  trailing,
  onPress,
  chevron,
  highlight,
}: ListItemProps) {
  const theme = useTheme();
  const content = (
    <View
      style={[
        styles.row,
        highlight && { backgroundColor: 'rgba(16,212,142,0.12)' },
      ]}
    >
      {leading}
      <View style={styles.texts}>
        <AppText
          variant="bodyStrong"
          numberOfLines={1}
          color={highlight ? theme.green : undefined}
        >
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" tone="faint" numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {trailing}
      {chevron ? (
        <Icon icon={ChevronRight} size={16} color={theme.faint} />
      ) : null}
    </View>
  );
  if (!onPress) return content;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
  },
  texts: { flex: 1, gap: 2 },
});
