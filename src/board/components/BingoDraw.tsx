import { Trophy } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { metaOf } from '@/shared/lib/ludo';
import { formatSoles } from '@/shared/lib/money';
import { radius, space, useTheme } from '@/shared/theme/theme';
import type { RoundState } from '@/shared/types/api';
import { AppText, Icon, ProgressBar } from '@/shared/ui';
import { useBingoProgress } from '../lib/bingo';

/** Bingo con ánfora: cuántas veces salió cada número (gana el primero en llegar a N). */
export function BingoDraw({ round, me }: { round: RoundState; me?: string }) {
  const theme = useTheme();
  const progress = useBingoProgress(round.draw);
  const winCount = round.draw?.winCount ?? 5;
  const drawing = !!progress && !progress.done;
  const winner = progress?.done
    ? progress.leaders[0] ?? null
    : round.winnerColor
    ? Number(round.winnerColor)
    : null;
  const maxCount = Math.max(
    1,
    ...(progress ? [...progress.counts.values()] : [1]),
  );

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        {progress?.last ? (
          <Animated.View key={progress.revealed} entering={ZoomIn.springify()}>
            <Ball n={progress.last} size={40} />
          </Animated.View>
        ) : (
          <AppText style={{ fontSize: 26 }}>🎱</AppText>
        )}
        <View style={{ flex: 1 }}>
          <AppText variant="bodyStrong" color="#fff">
            {winner !== null && !drawing
              ? `¡Ganó el ${winner}!`
              : drawing
              ? progress?.tiebreak
                ? 'Desempate…'
                : 'Sorteando…'
              : 'Sorteo listo'}
          </AppText>
          <AppText variant="micro" tone="muted">
            Primero en salir {winCount} veces gana · {progress?.revealed ?? 0}/
            {round.draw?.draws.length ?? 0} bolillas
          </AppText>
        </View>
        {round.prizePerSlotCents > 0 ? (
          <AppText variant="label" tone="gold">
            {formatSoles(round.prizePerSlotCents)} c/casilla
          </AppText>
        ) : null}
      </View>
      <View style={styles.grid}>
        {round.colors.map(c => {
          const n = Number(c.color);
          const count = progress?.counts.get(n) ?? 0;
          const mine = c.buyers.find(b => b.userId === me)?.quantity ?? 0;
          const won = winner === n && !drawing;
          return (
            <View
              key={c.color}
              style={[
                styles.card,
                {
                  borderColor: won ? theme.goldLight : 'rgba(255,255,255,0.12)',
                },
                won && { backgroundColor: 'rgba(245,183,10,0.18)' },
              ]}
            >
              <View style={styles.cardTop}>
                <Ball n={n} size={22} />
                {won ? (
                  <Icon icon={Trophy} size={12} color={theme.goldLight} />
                ) : null}
                <AppText
                  variant="bodyStrong"
                  color="#fff"
                  tabular
                  style={{ marginLeft: 'auto' }}
                >
                  {count}
                </AppText>
              </View>
              <ProgressBar
                value={(count / Math.max(winCount, maxCount)) * 100}
                color={metaOf(c.color).hex}
                height={4}
              />
              {mine > 0 ? (
                <AppText variant="micro" tone="green">
                  Tienes {mine}
                </AppText>
              ) : null}
            </View>
          );
        })}
      </View>
    </View>
  );
}

function Ball({ n, size }: { n: number; size: number }) {
  const hex = metaOf(String(n)).hex;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: hex,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View
        style={{
          width: size * 0.64,
          height: size * 0.64,
          borderRadius: size,
          backgroundColor: 'rgba(255,255,255,0.95)',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <AppText
          color={hex}
          style={{ fontWeight: '900', fontSize: size * 0.34 }}
        >
          {n}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginHorizontal: space.sm,
    marginBottom: space.xs,
    borderRadius: radius.lg + 2,
    backgroundColor: 'rgba(0,0,0,0.62)',
    padding: space.sm + 2,
    gap: space.sm,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.sm + 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  card: {
    width: '18.5%',
    borderRadius: radius.sm + 2,
    borderWidth: 1,
    padding: 5,
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
