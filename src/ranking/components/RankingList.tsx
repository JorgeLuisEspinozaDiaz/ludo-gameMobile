import { Medal } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { fmtInt } from '@/shared/lib/money';
import { radius, space, useTheme } from '@/shared/theme/theme';
import type { RankingEntry } from '@/shared/types/api';
import { AppText, EmptyState, Icon } from '@/shared/ui';
import { useRankingStore } from '../store/rankingStore';
import { LeagueBadge } from './LeagueBadge';

const MEDALS = ['#facc15', '#cbd5e1', '#d97706'];

/**
 * Ranking por puntos de RANKING (no bajan con canjes). Al cambiar el orden, cada fila se
 * desliza a su nuevo puesto (layout animation de Reanimated), como el FLIP de la web.
 */
export function RankingList({
  me,
  limit = 10,
}: {
  me?: string;
  limit?: number;
}) {
  const ranking = useRankingStore(s => s.ranking);
  const top = ranking.slice(0, limit);
  const mine = ranking.find(r => r.userId === me);
  const leader = top[0]?.rankingPoints || 1;
  if (!top.length)
    return (
      <EmptyState icon={Medal} message="Aún no hay jugadores con puntos." />
    );
  return (
    <View style={{ gap: 6 }}>
      {top.map(r => (
        <Row key={r.userId} entry={r} isMe={r.userId === me} leader={leader} />
      ))}
      {mine && mine.position > limit ? (
        <>
          <AppText tone="faint" align="center">
            ···
          </AppText>
          <Row entry={mine} isMe leader={leader} />
        </>
      ) : null}
    </View>
  );
}

function Row({
  entry,
  isMe,
  leader,
}: {
  entry: RankingEntry;
  isMe: boolean;
  leader: number;
}) {
  const theme = useTheme();
  return (
    <Animated.View
      layout={LinearTransition.springify().damping(16)}
      entering={FadeIn}
      style={[
        styles.row,
        isMe && {
          backgroundColor: 'rgba(16,212,142,0.15)',
          borderColor: 'rgba(16,212,142,0.5)',
          borderWidth: 1,
        },
      ]}
    >
      <View
        style={[
          styles.bar,
          { width: `${(entry.rankingPoints / leader) * 100}%` },
        ]}
      />
      <View style={styles.pos}>
        {MEDALS[entry.position - 1] ? (
          <Icon icon={Medal} size={18} color={MEDALS[entry.position - 1]} />
        ) : (
          <AppText variant="bodyStrong" tone="muted">
            {entry.position}
          </AppText>
        )}
      </View>
      <AppText
        variant={isMe ? 'bodyStrong' : 'body'}
        numberOfLines={1}
        style={styles.name}
      >
        {entry.displayName}
        {isMe ? (
          <AppText variant="caption" tone="green">
            {' (tú)'}
          </AppText>
        ) : null}
      </AppText>
      <LeagueBadge userId={entry.userId} />
      <AppText variant="bodyStrong" color={theme.goldLight} tabular>
        {fmtInt(entry.rankingPoints)}
      </AppText>
      <AppText variant="micro" tone="faint">
        pts
      </AppText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    borderRadius: radius.md,
    paddingHorizontal: space.sm + 2,
    paddingVertical: 9,
    backgroundColor: 'rgba(11,19,43,0.5)',
    overflow: 'hidden',
  },
  bar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(245,183,10,0.1)',
  },
  pos: { width: 26, alignItems: 'center' },
  name: { flex: 1 },
});
