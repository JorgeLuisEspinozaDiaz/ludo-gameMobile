import { Pressable, ScrollView, StyleSheet } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';
import { radius, space, useTheme } from '@/shared/theme/theme';
import { AppText } from '../atoms';

export interface SegmentedTab<K extends string> {
  key: K;
  label: string;
  /** Contador o puntito junto a la etiqueta. */
  badge?: string | null;
}

/** Molécula de pestañas internas (Mochila, Premios…). La activa se resalta con transición. */
export function SegmentedTabs<K extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: SegmentedTab<K>[];
  value: K;
  onChange: (key: K) => void;
}) {
  const theme = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {tabs.map(t => {
        const active = t.key === value;
        return (
          <Animated.View
            key={t.key}
            layout={LinearTransition.springify().damping(18)}
          >
            <Pressable
              onPress={() => onChange(t.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={[
                styles.tab,
                active
                  ? {
                      backgroundColor: 'rgba(245,183,10,0.16)',
                      borderColor: theme.gold,
                    }
                  : {
                      backgroundColor: 'rgba(255,255,255,0.05)',
                      borderColor: 'transparent',
                    },
              ]}
            >
              <AppText
                variant="bodyStrong"
                color={active ? '#fff' : theme.muted}
                style={{ fontSize: 13 }}
              >
                {t.label}
                {t.badge ? (
                  <AppText
                    variant="bodyStrong"
                    tone="gold"
                    style={{ fontSize: 13 }}
                  >{` ${t.badge}`}</AppText>
                ) : null}
              </AppText>
            </Pressable>
          </Animated.View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: space.xs + 2, paddingVertical: 2 },
  tab: {
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.sm + 2,
    borderWidth: 1,
  },
});
