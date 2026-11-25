import {
  CircleAlert,
  CircleCheck,
  Info,
  type LucideIcon,
} from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { radius, space, useTheme } from '@/shared/theme/theme';
import { AppText, Icon } from '../atoms';

export type NoticeTone = 'gold' | 'red' | 'green' | 'violet' | 'muted' | 'blue';

/** Molécula de aviso en línea (deuda, bono, retiro pendiente…). */
export function NoticeBanner({
  text,
  tone = 'gold',
  icon,
}: {
  text: string;
  tone?: NoticeTone;
  icon?: LucideIcon;
}) {
  const theme = useTheme();
  const color = {
    gold: theme.goldLight,
    red: '#fecaca',
    green: theme.green,
    violet: '#ddd6fe',
    muted: theme.muted,
    blue: '#bae6fd',
  }[tone];
  const bg = {
    gold: 'rgba(245,183,10,0.12)',
    red: 'rgba(255,61,110,0.15)',
    green: 'rgba(16,212,142,0.12)',
    violet: 'rgba(139,92,246,0.15)',
    muted: 'rgba(255,255,255,0.05)',
    blue: 'rgba(56,189,248,0.12)',
  }[tone];
  const glyph =
    icon ??
    (tone === 'red' ? CircleAlert : tone === 'green' ? CircleCheck : Info);
  return (
    <View
      style={[styles.box, { backgroundColor: bg }]}
      accessibilityRole={tone === 'red' ? 'alert' : 'text'}
    >
      <Icon icon={glyph} size={15} color={color} />
      <AppText variant="caption" color={color} style={styles.text}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    gap: space.sm,
    borderRadius: radius.sm + 2,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    alignItems: 'flex-start',
  },
  text: { flex: 1, lineHeight: 17 },
});
