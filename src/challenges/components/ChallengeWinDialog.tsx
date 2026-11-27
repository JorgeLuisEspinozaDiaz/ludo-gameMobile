import { Trophy } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSessionStore } from '@/auth';
import { mix, radius, space, useTheme } from '@/shared/theme/theme';
import { AppText, Confetti, Dialog, PulseHalo } from '@/shared/ui';
import { useChallengesStore } from '../store/challengesStore';
import { prizeLabel } from '../types';

const MEDALS = ['🥇', '🥈', '🥉'];

/** Anuncio cuando alguien gana un reto (evento `challenge:won`): trofeo, premio y podio. */
export function ChallengeWinDialog() {
  const theme = useTheme();
  const ev = useChallengesStore(s => s.challengeWon);
  const clear = useChallengesStore(s => s.clearWon);
  const me = useSessionStore(s => s.session?.userId);
  if (!ev) return null;
  const iWon = ev.winners.some(w => w.userId === me);
  const winners = [...ev.winners].sort((a, b) => a.position - b.position);
  return (
    <Dialog
      visible
      onClose={clear}
      hero={
        <View style={styles.hero}>
          <PulseHalo size={92} color={theme.gold} />
          <LinearGradient
            colors={[theme.goldLight, theme.gold, theme.goldDeep]}
            style={styles.trophy}
          >
            <Trophy size={38} color={theme.onAccent} strokeWidth={2.2} />
          </LinearGradient>
          {iWon ? (
            <View pointerEvents="none" style={styles.confetti}>
              <Confetti width={260} height={240} count={16} />
            </View>
          ) : null}
        </View>
      }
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
      <View
        style={[
          styles.prize,
          {
            borderColor: mix(theme.gold, theme.surface, 0.4),
            backgroundColor: mix(theme.gold, theme.surface, 0.88),
          },
        ]}
      >
        <AppText variant="label" tone="gold" align="center" style={styles.kicker}>
          PREMIO
        </AppText>
        <AppText variant="title" color="#fff" align="center">
          {prizeLabel(ev)}
        </AppText>
      </View>
      {winners.length ? (
        <View style={styles.list}>
          {winners.map((w, i) => {
            const mine = w.userId === me;
            return (
              <View
                key={w.userId}
                style={[
                  styles.row,
                  {
                    borderColor: mine ? theme.goldLight : theme.line,
                    backgroundColor: mine
                      ? 'rgba(245,183,10,0.12)'
                      : 'rgba(255,255,255,0.04)',
                  },
                ]}
              >
                <AppText variant="subtitle" style={styles.medal}>
                  {MEDALS[i] ?? `#${w.position}`}
                </AppText>
                <AppText
                  variant="bodyStrong"
                  numberOfLines={1}
                  style={styles.name}
                  color={mine ? theme.goldLight : undefined}
                >
                  {w.displayName}
                  {mine ? ' (tú)' : ''}
                </AppText>
                <AppText variant="caption" tone="muted" tabular>
                  {w.points} pts
                </AppText>
              </View>
            );
          })}
        </View>
      ) : (
        <AppText tone="muted" align="center">
          Terminó sin ganadores.
        </AppText>
      )}
      {!ev.finished && ev.remaining > 0 ? (
        <AppText variant="caption" tone="muted" align="center">
          Quedan {ev.remaining} premio(s): ¡sigue jugando!
        </AppText>
      ) : null}
    </Dialog>
  );
}

const styles = StyleSheet.create({
  hero: {
    alignSelf: 'center',
    width: 96,
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: -space.xs,
  },
  trophy: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  prize: {
    borderWidth: 1,
    borderRadius: radius.lg,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    gap: 2,
  },
  confetti: { position: 'absolute', left: -82, top: -8, width: 260, height: 240 },
  kicker: { letterSpacing: 1.4 },
  list: { gap: 6 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  medal: { width: 30, textAlign: 'center' },
  name: { flex: 1 },
});
