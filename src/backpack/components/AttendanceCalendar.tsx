import { CircleCheck } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { radius, useTheme } from '@/shared/theme/theme';
import { AppText, Icon } from '@/shared/ui';
import type { AttendanceDay } from '../api/backpackQueries';

/** Calendario de la semana: días con asistencia marcada (verde) y hoy (dorado). */
export function AttendanceCalendar({ days }: { days: AttendanceDay[] }) {
  const theme = useTheme();
  return (
    <View style={styles.row}>
      {days.map((d, i) => (
        <View key={d.date} style={styles.col}>
          <AppText variant="micro" tone="muted">
            {d.label}
          </AppText>
          <Animated.View
            entering={ZoomIn.delay(i * 50).springify()}
            style={[
              styles.day,
              d.attended
                ? { backgroundColor: theme.green }
                : d.isToday
                ? {
                    backgroundColor: 'rgba(245,183,10,0.2)',
                    borderWidth: 1,
                    borderColor: theme.gold,
                  }
                : { backgroundColor: 'rgba(255,255,255,0.05)' },
            ]}
          >
            {d.attended ? (
              <Icon icon={CircleCheck} size={15} color="#fff" />
            ) : (
              <AppText
                variant="micro"
                color={d.isToday ? theme.goldLight : theme.faint}
              >
                {d.date.length >= 8 ? d.date.slice(8) : d.label}
              </AppText>
            )}
          </Animated.View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 5 },
  col: { flex: 1, alignItems: 'center', gap: 3 },
  day: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
