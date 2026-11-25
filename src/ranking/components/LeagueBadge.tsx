import { Gem as GemIcon } from 'lucide-react-native';
import { View } from 'react-native';
import { useAccess } from '@/auth';
import { inkOn } from '@/shared/theme/theme';
import { AppText, Icon } from '@/shared/ui';
import { classify, positionOf } from '../lib/leagues';
import { useRankingStore } from '../store/rankingStore';

/** Distintivo de la liga del jugador según su puesto en el ranking (solo el top 10). */
export function LeagueBadge({ userId }: { userId: string | undefined }) {
  const leagues = useRankingStore(s => s.leagues);
  const ranking = useRankingStore(s => s.ranking);
  const enabled = useAccess().hasModule('leagues');
  const league = classify(leagues, positionOf(ranking, userId));
  if (!league || !enabled) return null;
  const ink = inkOn(league.color);
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        backgroundColor: league.color,
        borderRadius: 999,
        paddingHorizontal: 7,
        paddingVertical: 2,
      }}
    >
      <Icon icon={GemIcon} size={9} color={ink} />
      <AppText variant="micro" color={ink}>
        {league.name}
      </AppText>
    </View>
  );
}
