import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import { ChevronLeft, History } from 'lucide-react-native';
import type { RankingStackParamList } from '@/app/navigation/types';
import { useSessionStore } from '@/auth';
import { EmptyState, IconButton, ScreenTemplate } from '@/shared/ui';
import { RoundWinnersCard } from '../components/RoundWinnersCard';
import { useLiveRounds } from '../hooks/useLiveRounds';

/** Detalle de una ronda: quién ganó y cuánto. */
export function RoundDetailScreen() {
  const navigation = useNavigation();
  const { params } =
    useRoute<RouteProp<RankingStackParamList, 'RoundDetail'>>();
  const me = useSessionStore(s => s.session?.userId);
  const { rounds, numberOffset } = useLiveRounds();
  const round = rounds.find(r => r.id === params.roundId);
  return (
    <ScreenTemplate
      title="Detalle de la ronda"
      headerLeft={
        <IconButton
          icon={ChevronLeft}
          label="Volver"
          onPress={() => navigation.goBack()}
        />
      }
    >
      {round ? (
        <RoundWinnersCard round={round} numberOffset={numberOffset} me={me} />
      ) : (
        <EmptyState icon={History} message="No hay detalle de esa ronda." />
      )}
    </ScreenTemplate>
  );
}
