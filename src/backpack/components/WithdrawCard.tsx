import { Banknote, Clock } from 'lucide-react-native';
import { useState } from 'react';
import { formatSoles, parseSolesToCents } from '@/shared/lib/money';
import {
  AppText,
  BottomSheet,
  Button,
  NoticeBanner,
  TextField,
} from '@/shared/ui';
import { useRequestWithdrawal, useWithdrawals } from '../api/backpackQueries';

/**
 * Pedir el cobro del saldo a favor (POST /withdrawals/me). Le llega al organizador como alerta
 * y lo paga por Yape, Plin o efectivo; cuando resuelve, el socket avisa y la lista se recarga.
 */
export function WithdrawCard({ balanceCents }: { balanceCents: number }) {
  const { data } = useWithdrawals();
  const request = useRequestWithdrawal();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const pending = data?.find(w => w.status === 'PENDING');

  if (pending)
    return (
      <NoticeBanner
        icon={Clock}
        text={`Pediste cobrar ${formatSoles(
          pending.amountCents,
        )}: el organizador te lo pagará por Yape, Plin o en efectivo.`}
      />
    );
  if (balanceCents <= 0) return null;
  const cents = parseSolesToCents(amount);
  const valid = Number.isFinite(cents) && cents >= 100 && cents <= balanceCents;

  return (
    <>
      <Button
        title="Cobrar mi saldo"
        icon={Banknote}
        variant="success"
        onPress={() => {
          setAmount((balanceCents / 100).toFixed(2));
          setOpen(true);
        }}
      />
      <BottomSheet
        visible={open}
        onClose={() => !request.isPending && setOpen(false)}
        title="Cobrar saldo de mi Mochila"
        subtitle={`Tienes ${formatSoles(balanceCents)} a favor`}
      >
        <TextField
          label="¿Cuánto quieres cobrar? (S/)"
          value={amount}
          onChangeText={setAmount}
          keyboardType="decimal-pad"
          autoFocus
        />
        <AppText variant="caption" tone="muted">
          El organizador recibe tu pedido al instante. Cuando te pague, el monto
          se descuenta de tu Mochila. Mínimo S/ 1.00.
        </AppText>
        <Button
          variant="success"
          loading={request.isPending}
          disabled={!valid}
          title={valid ? `Pedir ${formatSoles(cents)}` : 'Pedir cobro'}
          onPress={() =>
            request.mutate(
              { amountCents: cents },
              { onSuccess: () => setOpen(false) },
            )
          }
        />
      </BottomSheet>
    </>
  );
}
