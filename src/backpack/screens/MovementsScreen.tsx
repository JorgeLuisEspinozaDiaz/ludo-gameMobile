import { useNavigation } from '@react-navigation/native';
import { ChevronLeft, ListOrdered } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { metaOf } from '@/shared/lib/ludo';
import {
  formatDateTime,
  formatSignedSoles,
  formatSoles,
} from '@/shared/lib/money';
import { balanceColor, useTheme } from '@/shared/theme/theme';
import type { WalletTxType } from '@/shared/types/api';
import {
  AppText,
  EmptyState,
  IconButton,
  ListItem,
  ScreenTemplate,
  SegmentedTabs,
  Surface,
} from '@/shared/ui';
import { useBackpackStore } from '../store/backpackStore';

const TX_LABEL: Record<WalletTxType, string> = {
  PURCHASE: 'Compra de casillas',
  PURCHASE_REVERSAL: 'Casillas liberadas',
  PAYMENT: 'Pago registrado',
  PRIZE: 'Premio',
  POINTS_REDEMPTION: 'Canje de puntos',
  ADJUSTMENT: 'Ajuste',
  PRIZE_REVERSAL: 'Premio revertido (corrección del ganador)',
  LEAGUE_PRIZE: 'Premio de liga',
  WITHDRAWAL: 'Cobro de Mochila',
  WELCOME_BONUS: 'Bono de bienvenida',
  ATTENDANCE_BONUS: 'Bono de asistencia',
  REFERRAL_COMMISSION: 'Comisión de referido',
};

/** Cuenta: compras por pagar y movimientos del ledger (llegan con `backpack:state`). */
export function MovementsScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const backpack = useBackpackStore(s => s.backpack);
  const [tab, setTab] = useState<'pending' | 'moves'>('pending');
  const pending = backpack?.pendingPurchases ?? [];
  const moves = backpack?.transactions ?? [];
  return (
    <ScreenTemplate
      title="Cuenta"
      headerLeft={
        <IconButton
          icon={ChevronLeft}
          label="Volver"
          onPress={() => navigation.goBack()}
        />
      }
    >
      <SegmentedTabs
        value={tab}
        onChange={setTab}
        tabs={[
          {
            key: 'pending',
            label: 'Por pagar',
            badge: pending.length ? `(${pending.length})` : null,
          },
          { key: 'moves', label: 'Movimientos' },
        ]}
      />
      <Surface padded={false}>
        {tab === 'pending' ? (
          pending.length === 0 ? (
            <EmptyState
              icon={ListOrdered}
              message="No tienes compras por pagar."
            />
          ) : (
            pending.map(p => (
              <ListItem
                key={p.id}
                title={`${p.quantity}× ${metaOf(p.color).label}`}
                subtitle={`Ronda #${p.roundNumber}`}
                leading={
                  <View
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: 6,
                      backgroundColor: metaOf(p.color).hex,
                    }}
                  />
                }
                trailing={
                  <AppText variant="bodyStrong" color={theme.red}>
                    -{formatSoles(p.amountCents)}
                  </AppText>
                }
              />
            ))
          )
        ) : moves.length === 0 ? (
          <EmptyState icon={ListOrdered} message="Aún no hay movimientos." />
        ) : (
          moves.map(t => (
            <ListItem
              key={t.id}
              title={`${TX_LABEL[t.type] ?? t.type}${
                t.method ? ` · ${t.method}` : ''
              }`}
              subtitle={`${formatDateTime(t.createdAt)}${
                t.note ? ` · ${t.note}` : ''
              }`}
              trailing={
                <AppText
                  variant="bodyStrong"
                  color={balanceColor(theme, t.amountCents)}
                >
                  {formatSignedSoles(t.amountCents)}
                </AppText>
              }
            />
          ))
        )}
      </Surface>
    </ScreenTemplate>
  );
}
