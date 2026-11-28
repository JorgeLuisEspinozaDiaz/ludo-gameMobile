import { useNavigation } from '@react-navigation/native';
import Clipboard from '@react-native-clipboard/clipboard';
import { ArrowLeft, Check, Copy, HandCoins, LogOut, Search, X } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { formatDateTime, formatSoles } from '@/shared/lib/money';
import { radius, space, useTheme } from '@/shared/theme/theme';
import {
  AppText,
  Badge,
  BottomSheet,
  Button,
  EmptyState,
  Icon,
  IconButton,
  NoticeBanner,
  ScreenTemplate,
  SegmentedTabs,
  Surface,
  TextField,
  toast,
} from '@/shared/ui';
import {
  ownerRequest,
  type OwnerGrant,
  type OwnerPayout,
  type OwnerPlayer,
  type OwnerRecharge,
  type OwnerRoom,
} from '../lib/ownerApi';
import { useOwnerStore } from '../store/ownerStore';

type Tab = 'recharges' | 'payouts' | 'coins';

const STATUS = {
  APPROVED: { text: 'Confirmada', color: '#10d48e', background: 'rgba(16,212,142,0.15)' },
  REJECTED: { text: 'Rechazada', color: '#ff7b9b', background: 'rgba(255,61,110,0.15)' },
  PENDING: { text: 'Pendiente', color: '#ffd95a', background: 'rgba(245,183,10,0.15)' },
} as const;

/**
 * Panel privado de las cuentas con corona: recargas de monedas por confirmar, retiros de regalos
 * de las salas por pagar y acreditar monedas sin pago. Mismas acciones que la consola; cada una
 * queda registrada con el nombre de esta cuenta.
 */
export function OwnerPanelScreen() {
  const navigation = useNavigation();
  const account = useOwnerStore(s => s.account);
  const token = useOwnerStore(s => s.token);
  const pending = useOwnerStore(s => s.pending);
  const [tab, setTab] = useState<Tab>('recharges');
  const [refreshKey, setRefreshKey] = useState(0);

  const leave = useCallback(() => {
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.navigate('Main' as never);
  }, [navigation]);

  // Sesión cerrada (desde otro lado o al salir): de vuelta al feed.
  useEffect(() => {
    if (!token || !account?.isOwner) leave();
  }, [token, account, leave]);

  if (!token || !account) return null;
  return (
    <ScreenTemplate
      title="Panel"
      subtitle={account.displayName}
      headerLeft={<IconButton icon={ArrowLeft} label="Volver" onPress={leave} />}
      headerRight={<IconButton icon={LogOut} label="Cerrar sesión" onPress={() => void useOwnerStore.getState().logout()} />}
      refreshing={false}
      onRefresh={() => {
        setRefreshKey(k => k + 1);
        void useOwnerStore.getState().refreshSummary();
      }}
    >
      <SegmentedTabs
        tabs={[
          { key: 'recharges', label: 'Recargas', badge: pending.recharges ? String(pending.recharges) : null },
          { key: 'payouts', label: 'Retiros', badge: pending.payouts ? String(pending.payouts) : null },
          { key: 'coins', label: 'Monedas' },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'recharges' ? <RechargesTab key={`r${refreshKey}`} token={token} /> : null}
      {tab === 'payouts' ? <PayoutsTab key={`p${refreshKey}`} token={token} /> : null}
      {tab === 'coins' ? <CoinsTab key={`c${refreshKey}`} token={token} /> : null}
    </ScreenTemplate>
  );
}

function useList<T>(path: string, token: string) {
  const [data, setData] = useState<T | null>(null);
  const load = useCallback(() => {
    ownerRequest<T>(path, { token })
      .then(setData)
      .catch(err => toast.error(err.message));
  }, [path, token]);
  useEffect(load, [load]);
  return { data, load };
}

const after = () => void useOwnerStore.getState().refreshSummary();

// ───────────────────────────── Recargas ─────────────────────────────

function RechargesTab({ token }: { token: string }) {
  const theme = useTheme();
  const { data, load } = useList<{ pending: OwnerRecharge[]; recent: OwnerRecharge[] }>('/owner/recharges', token);
  const [busy, setBusy] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<OwnerRecharge | null>(null);
  const [note, setNote] = useState('');

  const approve = async (r: OwnerRecharge) => {
    setBusy(r.id);
    try {
      await ownerRequest(`/owner/recharges/${r.id}/approve`, { method: 'POST', body: {}, token });
      toast.success(`${r.coins} monedas acreditadas a ${r.displayName}`);
      load();
      after();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const reject = async () => {
    if (!rejecting) return;
    const r = rejecting;
    setBusy(r.id);
    try {
      await ownerRequest(`/owner/recharges/${r.id}/reject`, { method: 'POST', body: { note: note.trim() || undefined }, token });
      toast.info(`Recarga de ${r.displayName} rechazada`);
      setRejecting(null);
      setNote('');
      load();
      after();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  if (!data) return <Loading />;
  return (
    <View style={styles.section}>
      {data.pending.length === 0 ? (
        <EmptyState icon={Check} title="Nada por confirmar" message="Cuando un jugador pida una recarga, aparecerá aquí." />
      ) : (
        data.pending.map(r => (
          <Surface key={r.id} style={styles.card}>
            <View style={styles.cardTop}>
              <View style={styles.flex}>
                <AppText variant="bodyStrong">{r.displayName}</AppText>
                <AppText variant="caption" tone="muted">
                  @{r.username} · {r.tenant.name}
                </AppText>
              </View>
              <View style={styles.amount}>
                <AppText variant="subtitle" color={theme.green} tabular>
                  {formatSoles(r.amountCents)}
                </AppText>
                <AppText variant="caption" tone="gold" tabular>
                  {r.coins} monedas
                </AppText>
              </View>
            </View>
            <AppText variant="caption" tone="faint">
              {formatDateTime(r.createdAt)}
              {r.operationCode ? ` · Op. ${r.operationCode}` : ' · sin n.º de operación'}
            </AppText>
            <View style={styles.actions}>
              <Button title="Llegó el pago" icon={Check} size="sm" fullWidth={false} loading={busy === r.id} onPress={() => void approve(r)} style={styles.flex} />
              <Button title="Rechazar" icon={X} size="sm" variant="ghost" fullWidth={false} disabled={busy === r.id} onPress={() => setRejecting(r)} />
            </View>
          </Surface>
        ))
      )}
      <History
        items={data.recent.map(r => ({
          id: r.id,
          status: r.status,
          title: `${r.displayName} · ${r.tenant.name}`,
          detail: `${formatSoles(r.amountCents)} · ${r.coins} monedas${r.resolvedBy ? ` · por ${r.resolvedBy}` : ''}`,
          at: r.resolvedAt ?? r.createdAt,
          note: r.note,
        }))}
      />
      <BottomSheet visible={!!rejecting} onClose={() => setRejecting(null)} title="Rechazar recarga" subtitle={rejecting ? `${rejecting.displayName} · ${formatSoles(rejecting.amountCents)}` : undefined}>
        <TextField label="Motivo (lo ve el jugador, opcional)" value={note} onChangeText={setNote} maxLength={200} placeholder="No encontramos el pago en Yape" />
        <Button title="Rechazar" variant="danger" loading={!!rejecting && busy === rejecting.id} onPress={() => void reject()} />
      </BottomSheet>
    </View>
  );
}

// ───────────────────────────── Retiros de las salas ─────────────────────────────

function PayoutsTab({ token }: { token: string }) {
  const theme = useTheme();
  const { data, load } = useList<{ pending: OwnerPayout[]; recent: OwnerPayout[] }>('/owner/payouts', token);
  const [busy, setBusy] = useState<string | null>(null);
  const [paying, setPaying] = useState<OwnerPayout | null>(null);
  const [rejecting, setRejecting] = useState<OwnerPayout | null>(null);
  const [text, setText] = useState('');

  const resolve = async (p: OwnerPayout, kind: 'approve' | 'reject') => {
    setBusy(p.id);
    try {
      await ownerRequest(`/owner/payouts/${p.id}/${kind}`, {
        method: 'POST',
        body: kind === 'approve' ? { reference: text.trim() || undefined } : { note: text.trim() || undefined },
        token,
      });
      if (kind === 'approve') toast.success(`Retiro de ${p.tenant.name} marcado como pagado`);
      else toast.info(`Retiro de ${p.tenant.name} rechazado`);
      setPaying(null);
      setRejecting(null);
      setText('');
      load();
      after();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(null);
    }
  };

  if (!data) return <Loading />;
  return (
    <View style={styles.section}>
      {data.pending.length === 0 ? (
        <EmptyState icon={Check} title="Nada por pagar" message="Cuando una sala pida el retiro de sus regalos, aparecerá aquí." />
      ) : (
        data.pending.map(p => (
          <Surface key={p.id} style={styles.card}>
            <View style={styles.cardTop}>
              <View style={styles.flex}>
                <AppText variant="bodyStrong">{p.tenant.name}</AppText>
                <AppText variant="caption" tone="muted">
                  pidió {p.requestedByName} · {formatDateTime(p.createdAt)}
                </AppText>
              </View>
              <View style={styles.amount}>
                <AppText variant="subtitle" color={theme.green} tabular>
                  {formatSoles(p.amountCents)}
                </AppText>
                <AppText variant="caption" tone="faint" tabular>
                  {p.sharePercent}% de {formatSoles(p.grossCents)}
                </AppText>
              </View>
            </View>
            <Pressable
              onPress={() => {
                Clipboard.setString(p.yapeNumber.replace(/\s/g, ''));
                toast.success('Número de Yape copiado');
              }}
              style={[styles.yape, { borderColor: theme.line }]}
              accessibilityRole="button"
              accessibilityLabel={`Yape ${p.yapeNumber} a nombre de ${p.yapeName}. Toca para copiar`}
            >
              <View style={styles.flex}>
                <AppText variant="bodyStrong" tabular>
                  {p.yapeNumber}
                </AppText>
                <AppText variant="caption" tone="muted">
                  {p.yapeName}
                </AppText>
              </View>
              <Icon icon={Copy} size={16} color={theme.muted} />
            </Pressable>
            <View style={styles.actions}>
              <Button title="Ya le pagué" icon={Check} size="sm" fullWidth={false} disabled={busy === p.id} onPress={() => { setText(''); setPaying(p); }} style={styles.flex} />
              <Button title="Rechazar" icon={X} size="sm" variant="ghost" fullWidth={false} disabled={busy === p.id} onPress={() => { setText(''); setRejecting(p); }} />
            </View>
          </Surface>
        ))
      )}
      <History
        items={data.recent.map(p => ({
          id: p.id,
          status: p.status,
          title: `${p.tenant.name} · ${formatSoles(p.amountCents)}`,
          detail: `Yape ${p.yapeNumber}${p.reference ? ` · Op. ${p.reference}` : ''}${p.resolvedBy ? ` · por ${p.resolvedBy}` : ''}`,
          at: p.resolvedAt ?? p.createdAt,
          note: p.note,
        }))}
      />
      <BottomSheet visible={!!paying} onClose={() => setPaying(null)} title="Marcar como pagado" subtitle={paying ? `${paying.tenant.name} · ${formatSoles(paying.amountCents)}` : undefined}>
        <TextField label="N.º de operación del Yape (opcional)" value={text} onChangeText={v => setText(v.replace(/[^0-9A-Za-z-]/g, '').slice(0, 40))} keyboardType="number-pad" placeholder="12345678" />
        <Button title="Confirmar pago" icon={Check} loading={!!paying && busy === paying.id} onPress={() => paying && void resolve(paying, 'approve')} />
      </BottomSheet>
      <BottomSheet visible={!!rejecting} onClose={() => setRejecting(null)} title="Rechazar retiro" subtitle={rejecting ? `${rejecting.tenant.name} · ${formatSoles(rejecting.amountCents)}` : undefined}>
        <TextField label="Motivo (lo ve la sala, opcional)" value={text} onChangeText={setText} maxLength={200} placeholder="El número de Yape no es válido" />
        <Button title="Rechazar" variant="danger" loading={!!rejecting && busy === rejecting.id} onPress={() => rejecting && void resolve(rejecting, 'reject')} />
      </BottomSheet>
    </View>
  );
}

// ───────────────────────────── Acreditar monedas ─────────────────────────────

function CoinsTab({ token }: { token: string }) {
  const theme = useTheme();
  const { data: rooms } = useList<OwnerRoom[]>('/owner/grant-tenants', token);
  const { data: history, load: loadHistory } = useList<OwnerGrant[]>('/owner/grants', token);
  const [room, setRoom] = useState<OwnerRoom | null>(null);
  const [q, setQ] = useState('');
  const [players, setPlayers] = useState<OwnerPlayer[]>([]);
  const [player, setPlayer] = useState<OwnerPlayer | null>(null);
  const [coins, setCoins] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setPlayer(null);
    if (!room) return setPlayers([]);
    const t = setTimeout(() => {
      ownerRequest<OwnerPlayer[]>(`/owner/players?tenant=${encodeURIComponent(room.subdomain)}&q=${encodeURIComponent(q.trim())}`, { token })
        .then(setPlayers)
        .catch(err => toast.error(err.message));
    }, 300);
    return () => clearTimeout(t);
  }, [room, q, token]);

  const n = Number(coins);
  const valid = !!room && !!player && Number.isInteger(n) && n > 0 && reason.trim().length >= 3;

  const grant = async () => {
    if (!valid || busy || !room || !player) return;
    setBusy(true);
    try {
      const res = await ownerRequest<{ coins: number }>('/owner/grants', {
        body: { tenant: room.subdomain, username: player.username, coins: n, reason: reason.trim() },
        token,
      });
      toast.success(`${n} monedas acreditadas a ${player.displayName} (ahora tiene ${res.coins})`);
      setPlayer({ ...player, coins: res.coins });
      setPlayers(list => list.map(p => (p.id === player.id ? { ...p, coins: res.coins } : p)));
      setCoins('');
      setReason('');
      loadHistory();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.section}>
      <NoticeBanner tone="muted" text="Las monedas llegan al jugador al instante, sin pago ni solicitud. Si las regala, suman a lo que la sala retira." />
      <AppText variant="label" tone="muted">
        SALA
      </AppText>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {(rooms ?? []).map(r => {
          const active = room?.id === r.id;
          return (
            <Pressable
              key={r.id}
              onPress={() => setRoom(r)}
              style={[styles.chip, { borderColor: active ? theme.goldLight : theme.line, backgroundColor: active ? 'rgba(245,183,10,0.15)' : 'rgba(255,255,255,0.04)' }]}
            >
              <AppText variant="caption" color={active ? theme.goldLight : theme.text} style={styles.bold}>
                {r.name}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>
      {room ? (
        <>
          <TextField label="Jugador" value={q} onChangeText={setQ} placeholder="Buscar por usuario o nombre" autoCapitalize="none" />
          <Surface padded={false}>
            {players.length === 0 ? (
              <AppText variant="caption" tone="muted" align="center" style={styles.emptyPlayers}>
                Sin jugadores con ese nombre.
              </AppText>
            ) : (
              players.map(p => (
                <Pressable
                  key={p.id}
                  onPress={() => setPlayer(p)}
                  style={[styles.player, player?.id === p.id && { backgroundColor: 'rgba(245,183,10,0.15)' }]}
                >
                  <View style={styles.flex}>
                    <AppText variant="bodyStrong" numberOfLines={1}>
                      {p.displayName}
                    </AppText>
                    <AppText variant="caption" tone="muted">
                      @{p.username}
                    </AppText>
                  </View>
                  <AppText variant="caption" tone="gold" tabular>
                    {p.coins} monedas
                  </AppText>
                </Pressable>
              ))
            )}
          </Surface>
        </>
      ) : (
        <AppText variant="caption" tone="muted">
          Elige la sala del jugador.
        </AppText>
      )}
      <TextField label="Monedas" value={coins} onChangeText={v => setCoins(v.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" placeholder="Ej.: 100" />
      <TextField label="Motivo" value={reason} onChangeText={setReason} maxLength={200} placeholder="Ej.: premio del sorteo" />
      <Button
        title={player ? `Acreditar ${coins || 0} monedas a ${player.displayName}` : 'Elige un jugador'}
        icon={HandCoins}
        loading={busy}
        disabled={!valid}
        onPress={() => void grant()}
      />
      {(history ?? []).length ? (
        <History
          title="Últimas acreditaciones"
          items={(history ?? []).map(g => ({
            id: g.id,
            status: 'APPROVED' as const,
            statusText: `+${g.coins}`,
            title: `${g.displayName} · ${g.tenant.name}`,
            detail: `por ${g.grantedBy} · ${g.reason}`,
            at: g.createdAt,
            note: null,
          }))}
        />
      ) : null}
    </View>
  );
}

// ───────────────────────────── Comunes ─────────────────────────────

function History({
  items,
  title = 'Historial',
}: {
  title?: string;
  items: { id: string; status: keyof typeof STATUS; statusText?: string; title: string; detail: string; at: string; note: string | null }[];
}) {
  if (!items.length) return null;
  return (
    <View style={styles.history}>
      <AppText variant="label" tone="muted">
        {title.toUpperCase()}
      </AppText>
      {items.map(i => {
        const st = STATUS[i.status];
        return (
          <View key={i.id} style={styles.historyRow}>
            <Badge text={i.statusText ?? st.text} color={st.color} background={st.background} />
            <View style={styles.flex}>
              <AppText variant="caption" style={styles.bold} numberOfLines={1}>
                {i.title}
              </AppText>
              <AppText variant="micro" tone="muted" numberOfLines={2}>
                {i.detail}
                {i.note ? ` · ${i.note}` : ''}
              </AppText>
            </View>
            <AppText variant="micro" tone="faint">
              {formatDateTime(i.at)}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}

function Loading() {
  return (
    <View style={styles.loading}>
      <Icon icon={Search} size={20} color="rgba(255,255,255,0.3)" />
      <AppText variant="caption" tone="muted">
        Cargando…
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.md },
  flex: { flex: 1 },
  bold: { fontWeight: '800' },
  card: { gap: space.sm },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  amount: { alignItems: 'flex-end' },
  actions: { flexDirection: 'row', gap: space.sm, marginTop: space.xs },
  yape: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  chips: { gap: space.xs, paddingVertical: 2 },
  chip: { borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: 7 },
  player: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.md, paddingVertical: space.sm },
  emptyPlayers: { padding: space.md },
  history: { gap: space.sm, marginTop: space.md },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  loading: { alignItems: 'center', gap: space.sm, paddingVertical: space.xl },
});
