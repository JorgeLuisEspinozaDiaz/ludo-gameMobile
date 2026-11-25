import { View } from 'react-native';
import { useSessionStore } from '@/auth';
import { space } from '@/shared/theme/theme';
import { AppText, Dialog, ListItem, Surface } from '@/shared/ui';
import { useChallengesStore } from '../store/challengesStore';
import { prizeLabel } from '../types';

/** Anuncio cuando alguien gana un reto (evento `challenge:won`). */
export function ChallengeWinDialog() {
  const ev = useChallengesStore(s => s.challengeWon);
  const clear = useChallengesStore(s => s.clearWon);
  const me = useSessionStore(s => s.session?.userId);
  if (!ev) return null;
  const iWon = ev.winners.some(w => w.userId === me);
  return (
    <Dialog
      visible
      onClose={clear}
      title={
        ev.winners.length
          ? iWon
            ? '¡Ganaste el reto!'
            : '¡Tenemos ganador del reto!'
          : 'Reto terminado'
      }
      message={ev.name}
      confirmLabel="¡Genial!"
      onConfirm={clear}
      cancelLabel={null}
    >
      <AppText variant="title" tone="gold" align="center">
        🏆 {prizeLabel(ev)}
      </AppText>
      {ev.winners.length ? (
        <Surface padded={false}>
          {ev.winners.map(w => (
            <ListItem
              key={w.userId}
              title={`${w.displayName}${w.userId === me ? ' (tú)' : ''}`}
              highlight={w.userId === me}
              leading={
                <AppText variant="bodyStrong" tone="gold">
                  #{w.position}
                </AppText>
              }
              trailing={<AppText tone="muted">{w.points} pts</AppText>}
            />
          ))}
        </Surface>
      ) : (
        <AppText tone="muted" align="center">
          Terminó sin ganadores.
        </AppText>
      )}
      {!ev.finished && ev.remaining > 0 ? (
        <View style={{ paddingTop: space.xs }}>
          <AppText variant="caption" tone="muted" align="center">
            Quedan {ev.remaining} premio(s): ¡sigue jugando!
          </AppText>
        </View>
      ) : null}
    </Dialog>
  );
}
