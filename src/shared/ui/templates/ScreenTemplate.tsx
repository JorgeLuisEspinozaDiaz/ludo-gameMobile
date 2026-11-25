import type { ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { space, useTheme } from '@/shared/theme/theme';
import { ScreenHeader } from '../organisms/ScreenHeader';

export interface ScreenTemplateProps {
  title: string;
  subtitle?: string;
  headerLeft?: ReactNode;
  headerRight?: ReactNode;
  children: ReactNode;
  /** false = el contenido maneja su propio scroll (listas). */
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
}

/** Plantilla estándar de pantalla: fondo de la sala, cabecera y contenido con scroll. */
export function ScreenTemplate({
  title,
  subtitle,
  headerLeft,
  headerRight,
  children,
  scroll = true,
  refreshing = false,
  onRefresh,
}: ScreenTemplateProps) {
  const theme = useTheme();
  return (
    <LinearGradient colors={[theme.deep, theme.night]} style={styles.fill}>
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.fill}>
        <ScreenHeader
          title={title}
          subtitle={subtitle}
          left={headerLeft}
          right={headerRight}
        />
        {scroll ? (
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            refreshControl={
              onRefresh ? (
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={onRefresh}
                  tintColor={theme.goldLight}
                  colors={[theme.gold]}
                />
              ) : undefined
            }
          >
            {children}
          </ScrollView>
        ) : (
          <View style={styles.fill}>{children}</View>
        )}
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { padding: space.lg, gap: space.md, paddingBottom: space.xxl * 2 },
});
