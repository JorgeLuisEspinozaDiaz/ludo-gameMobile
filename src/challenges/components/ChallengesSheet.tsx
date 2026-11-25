import { Flame } from 'lucide-react-native';
import { ActivityIndicator } from 'react-native';
import { useNow } from '@/shared/hooks/useNow';
import { useTheme } from '@/shared/theme/theme';
import { BottomSheet, EmptyState } from '@/shared/ui';
import { useRoomChallenges } from '../hooks/useRoomChallenges';
import { ChallengeCard } from './ChallengeCard';

/** Hoja con los retos activos de la sala. */
export function ChallengesSheet({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const theme = useTheme();
  const { data, isLoading } = useRoomChallenges(visible);
  const now = useNow(visible ? 30_000 : null);
  return (
    <BottomSheet visible={visible} onClose={onClose} title="Retos de la sala">
      {isLoading ? <ActivityIndicator color={theme.goldLight} /> : null}
      {data && !data.active.length ? (
        <EmptyState icon={Flame} message="No hay retos activos ahora." />
      ) : null}
      {data?.active.map((c, i) => (
        <ChallengeCard key={c.id} challenge={c} now={now} index={i} />
      ))}
    </BottomSheet>
  );
}
