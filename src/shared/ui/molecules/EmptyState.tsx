import type { ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { space, useTheme } from '@/shared/theme/theme';
import { AppText, Icon, type LucideIcon } from '../atoms';

/** Molécula para listas vacías o estados sin datos. */
export function EmptyState({
  icon,
  title,
  message,
  action,
}: {
  icon?: LucideIcon;
  title?: string;
  message: string;
  action?: ReactNode;
}) {
  const theme = useTheme();
  return (
    <Animated.View
      entering={FadeIn.duration(300)}
      style={{
        alignItems: 'center',
        gap: space.sm,
        paddingVertical: space.xxl,
        paddingHorizontal: space.lg,
      }}
    >
      {icon ? <Icon icon={icon} size={36} color={theme.faint} /> : null}
      {title ? (
        <AppText variant="subtitle" align="center">
          {title}
        </AppText>
      ) : null}
      <AppText variant="body" tone="muted" align="center">
        {message}
      </AppText>
      {action ? (
        <View style={{ alignSelf: 'stretch', marginTop: space.sm }}>
          {action}
        </View>
      ) : null}
    </Animated.View>
  );
}
