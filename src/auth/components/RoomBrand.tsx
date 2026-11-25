import { Dices, House } from 'lucide-react-native';
import { Image, StyleSheet, View } from 'react-native';
import { absoluteUrl } from '@/shared/config/app.config';
import { radius, space, useTheme } from '@/shared/theme/theme';
import { AppText, Badge, Gem, Icon } from '@/shared/ui';
import { brandTitle } from '../lib/tenant';
import { useSessionStore } from '../store/sessionStore';

/** Cabecera de marca de la sala (logo, nombre y "Sala …"), o la marca LudoLive sin sala. */
export function RoomBrand({ subtitle }: { subtitle: string }) {
  const theme = useTheme();
  const tenant = useSessionStore(s => s.tenant);
  const tenantKey = useSessionStore(s => s.tenantKey);
  const logo = absoluteUrl(tenantKey, tenant?.brandLogoUrl);
  return (
    <View style={styles.wrap}>
      {logo ? (
        <Image source={{ uri: logo }} style={styles.logo} />
      ) : tenant ? (
        <View
          style={[
            styles.logo,
            {
              backgroundColor: theme.blue,
              alignItems: 'center',
              justifyContent: 'center',
            },
          ]}
        >
          <Icon icon={Dices} size={40} color="#fff" />
        </View>
      ) : (
        <View style={styles.gems}>
          {(['RED', 'GREEN', 'YELLOW', 'BLUE'] as const).map((c, i) => (
            <Gem key={c} color={c} size={34 + (i % 2) * 10} />
          ))}
        </View>
      )}
      <AppText variant="display" align="center">
        {brandTitle(tenant)}
      </AppText>
      <AppText variant="caption" tone="muted" align="center">
        {subtitle}
      </AppText>
      {tenant ? (
        <Badge
          icon={House}
          text={tenant.name}
          color="#fff"
          background="rgba(47,107,255,0.45)"
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: space.sm },
  logo: { width: 84, height: 84, borderRadius: radius.xl },
  gems: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
});
