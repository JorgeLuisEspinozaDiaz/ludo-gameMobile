import { Backpack as BackpackIcon, Star, Trophy } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { balanceColor, radius, space, useTheme } from '@/shared/theme/theme';
import type { Backpack } from '@/shared/types/api';
import { AnimatedCounter, AppText, Icon, StatTile } from '@/shared/ui';

/** Saldo de la Mochila (rojo deuda / blanco cero / verde a favor) y puntos, animados. */
export function BalanceCard({ backpack }: { backpack: Backpack }) {
  const theme = useTheme();
  const { balanceCents, withdrawableBalanceCents, points, rankingPoints } =
    backpack;
  const caption =
    balanceCents < 0
      ? 'Deuda pendiente'
      : withdrawableBalanceCents > 0
      ? 'Saldo a favor (retirable)'
      : balanceCents > 0
      ? 'Saldo solo para jugar'
      : 'Estás al día';
  return (
    <Animated.View entering={FadeInDown.springify().damping(16)}>
      <LinearGradient
        colors={[`${theme.blue}cc`, `${theme.blue}22`]}
        style={styles.card}
      >
        <View style={styles.title}>
          <Icon icon={BackpackIcon} size={13} color={theme.muted} />
          <AppText variant="label" tone="muted">
            MI MOCHILA
          </AppText>
        </View>
        <AnimatedCounter
          value={balanceCents}
          format="signedSoles"
          style={[styles.balance, { color: balanceColor(theme, balanceCents) }]}
        />
        <AppText variant="caption" tone="muted">
          {caption}
        </AppText>
        <View style={styles.stats}>
          <StatTile
            label="Puntos"
            value={
              <Points value={points} icon={Star} color={theme.goldLight} />
            }
            hint="para canjear"
          />
          <StatTile
            label="Ranking"
            value={<Points value={rankingPoints} icon={Trophy} color="#fff" />}
            hint="no bajan"
          />
        </View>
      </LinearGradient>
    </Animated.View>
  );
}

function Points({
  value,
  icon,
  color,
}: {
  value: number;
  icon: typeof Star;
  color: string;
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <Icon icon={icon} size={14} color={color} />
      <AnimatedCounter
        value={value}
        style={{ color, fontSize: 17, fontWeight: '900' }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.xl, padding: space.lg, gap: 2 },
  title: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2 },
  balance: { fontSize: 34, fontWeight: '900' },
  stats: { flexDirection: 'row', gap: space.sm, marginTop: space.md },
});
