import Clipboard from '@react-native-clipboard/clipboard';
import { Banknote, Copy, Gift, Share2 } from 'lucide-react-native';
import { Pressable, Share, StyleSheet, View } from 'react-native';
import {
  formatDate,
  formatDateTime,
  formatSignedSoles,
  formatSoles,
} from '@/shared/lib/money';
import { radius, space, useTheme } from '@/shared/theme/theme';
import {
  AppText,
  Button,
  EmptyState,
  Icon,
  ListItem,
  SectionHeader,
  StatTile,
  Surface,
  toast,
} from '@/shared/ui';
import { useClaimReferrals, type ReferralsData } from '../api/backpackQueries';

/** Referidos: link para invitar (página /ver con ?ref=), comisión por cobrar e historial. */
export function ReferralsCard({
  data,
  link,
  percent,
}: {
  data: ReferralsData;
  link: string;
  percent: number | null;
}) {
  const theme = useTheme();
  const claim = useClaimReferrals();
  const copy = () => {
    Clipboard.setString(link);
    toast.success('Link de referido copiado');
  };
  const share = () =>
    void Share.share({
      message: `Únete y juega en vivo conmigo 🎲 ${link}`,
      url: link,
    }).catch(copy);

  return (
    <View style={{ gap: space.md }}>
      <Surface tint={theme.gold} style={{ gap: space.sm }}>
        <View
          style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}
        >
          <Icon icon={Gift} size={12} color={theme.goldLight} />
          <AppText variant="label" tone="gold">
            BONO REFERIDO
          </AppText>
        </View>
        <AppText variant="subtitle">Invita a tus amigos y gana</AppText>
        {percent ? (
          <AppText tone="muted">
            <AppText variant="display" color="#f5b52e">
              {percent}%
            </AppText>{' '}
            de cada compra que haga tu amigo
          </AppText>
        ) : (
          <AppText variant="caption" tone="muted">
            Gana comisión con cada amigo que juegue con tu link.
          </AppText>
        )}
        <Button icon={Share2} title="Invita & Gana" onPress={share} />
        <Pressable
          onPress={copy}
          style={styles.link}
          accessibilityLabel="Copiar link de referido"
        >
          <AppText
            variant="caption"
            tone="muted"
            numberOfLines={1}
            style={{ flex: 1 }}
          >
            {link}
          </AppText>
          <Icon icon={Copy} size={14} color="#fff" />
        </Pressable>
      </Surface>

      <Surface style={{ gap: space.sm + 2 }}>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <StatTile label="Amigos" value={String(data.referredCount)} />
          <StatTile
            label="Para cobrar"
            value={formatSignedSoles(data.pendingCents)}
            color={theme.goldLight}
          />
          <StatTile
            label="Ya cobrado"
            value={formatSignedSoles(data.claimedCents)}
          />
        </View>
        <Button
          variant="success"
          icon={Banknote}
          loading={claim.isPending}
          disabled={data.pendingCents <= 0}
          title={
            data.pendingCents > 0
              ? `Cobrar ${formatSoles(data.pendingCents)}`
              : 'Sin comisión pendiente'
          }
          onPress={() => claim.mutate()}
        />
      </Surface>

      <SectionHeader title={`Mis referidos (${data.referred.length})`} />
      <Surface padded={false}>
        {data.referred.length ? (
          data.referred.map(r => (
            <ListItem
              key={r.id}
              title={r.displayName}
              trailing={
                <AppText variant="caption" tone="faint">
                  {formatDate(r.createdAt)}
                </AppText>
              }
            />
          ))
        ) : (
          <EmptyState message="Todavía no tienes referidos ingresados." />
        )}
      </Surface>

      <SectionHeader title={`Historial de cobros (${data.claims.length})`} />
      <Surface padded={false}>
        {data.claims.length ? (
          data.claims.map(c => (
            <ListItem
              key={c.id}
              title={c.note || 'Comisión cobrada'}
              subtitle={formatDateTime(c.createdAt)}
              trailing={
                <AppText variant="bodyStrong" tone="gold">
                  {formatSignedSoles(c.amountCents)}
                </AppText>
              }
            />
          ))
        ) : (
          <EmptyState message="Aún no has cobrado comisiones al saldo." />
        )}
      </Surface>
    </View>
  );
}

const styles = StyleSheet.create({
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: radius.md,
    padding: space.sm + 2,
  },
});
