import { ArrowRight, ShieldCheck } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import {
  BASE_DOMAIN,
  isValidTenantKey,
  normalizeTenantInput,
} from '@/shared/config/app.config';
import { space, useTheme } from '@/shared/theme/theme';
import {
  AppText,
  AuthTemplate,
  Button,
  Icon,
  NoticeBanner,
  TextField,
} from '@/shared/ui';
import { RoomBrand } from '../components/RoomBrand';
import { useSelectTenant } from '../hooks/useSelectTenant';

/**
 * Elige tu sala. En la web la sala sale del subdominio (pequitas.remcode.pe); en la app el
 * jugador escribe ese nombre una vez y queda guardado.
 */
export function SelectRoomScreen() {
  const theme = useTheme();
  const [value, setValue] = useState('');
  const select = useSelectTenant();
  const key = normalizeTenantInput(value);
  const formatError =
    value.trim() && !isValidTenantKey(key)
      ? 'Solo letras, números y guiones.'
      : null;

  const submit = () => {
    if (!isValidTenantKey(key) || select.isPending) return;
    select.mutate(key);
  };

  return (
    <AuthTemplate
      hero={
        <RoomBrand subtitle="Rondas en vivo, casillas y premios al instante" />
      }
      footer={
        <View
          style={{ flexDirection: 'row', gap: space.xs, alignItems: 'center' }}
        >
          <Icon icon={ShieldCheck} size={13} color={theme.faint} />
          <AppText variant="caption" tone="faint" align="center">
            Misma cuenta que en la web: saldo, puntos y premios sincronizados.
          </AppText>
        </View>
      }
    >
      <AppText variant="title">Elige tu sala</AppText>
      <AppText variant="caption" tone="muted">
        Escribe el nombre de la sala que te dio el organizador (lo ves en su
        enlace: sala.{BASE_DOMAIN}).
      </AppText>
      <TextField
        value={value}
        onChangeText={v => {
          setValue(v);
          select.reset();
        }}
        placeholder="nombre-de-la-sala"
        autoCapitalize="none"
        autoCorrect={false}
        autoFocus
        returnKeyType="go"
        onSubmitEditing={submit}
        suffix={`.${BASE_DOMAIN}`}
        error={formatError}
        accessibilityLabel="Nombre de la sala"
      />
      {select.error ? (
        <NoticeBanner tone="red" text={select.error.message} />
      ) : null}
      <Button
        title={select.isPending ? 'Buscando sala…' : 'Continuar'}
        icon={ArrowRight}
        loading={select.isPending}
        disabled={!isValidTenantKey(key)}
        onPress={submit}
      />
    </AuthTemplate>
  );
}
