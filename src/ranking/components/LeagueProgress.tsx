import { Trophy } from 'lucide-react-native';
import { View } from 'react-native';
import { fmtInt } from '@/shared/lib/money';
import { space, useTheme } from '@/shared/theme/theme';
import { AppText, Icon, ProgressBar, Surface } from '@/shared/ui';
import { leagueProgress } from '../lib/leagues';
import { useRankingStore } from '../store/rankingStore';
import { LeagueBadge } from './LeagueBadge';

/** Liga actual, puesto y cuánto falta para la siguiente (no baja al canjear puntos). */
export function LeagueProgress({
  userId,
  rankingPoints,
}: {
  userId: string;
  rankingPoints: number;
}) {
  const theme = useTheme();
  const leagues = useRankingStore(s => s.leagues);
  const ranking = useRankingStore(s => s.ranking);
  const { position, league, next, progress, toNext } = leagueProgress(
    leagues,
    ranking,
    userId,
    rankingPoints,
  );
  return (
    <Surface style={{ gap: space.xs + 2 }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: space.sm,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <LeagueBadge userId={userId} />
          <Icon icon={Trophy} size={11} color={theme.muted} />
          <AppText variant="caption" tone="muted" tabular>
            {fmtInt(rankingPoints)}
            {position ? ` · #${position}` : ''}
          </AppText>
        </View>
        <AppText
          variant="micro"
          tone="muted"
          style={{ flexShrink: 1, textAlign: 'right' }}
        >
          {next
            ? `${fmtInt(toNext)} pts para ${next.name}`
            : league
            ? 'Liga máxima'
            : 'Las ligas son del top 10'}
        </AppText>
      </View>
      <ProgressBar
        value={progress * 100}
        color={[theme.neon, theme.neonCyan]}
        height={4}
      />
    </Surface>
  );
}
