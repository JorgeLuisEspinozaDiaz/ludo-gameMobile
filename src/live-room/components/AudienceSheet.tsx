import { Eye } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useSessionStore } from '@/auth';
import { space, useTheme } from '@/shared/theme/theme';
import type { AudienceList } from '@/shared/types/api';
import {
  AppText,
  Avatar,
  Badge,
  BottomSheet,
  Dot,
  EmptyState,
  Icon,
  ListItem,
  Surface,
} from '@/shared/ui';
import { useLiveRoomStore } from '../store/liveRoomStore';

/** Quién está en la sala ahora (socket `live:audience`); se actualiza cuando cambia el contador. */
export function AudienceSheet({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const theme = useTheme();
  const viewerCount = useLiveRoomStore(s => s.live.viewerCount);
  const fetchAudience = useLiveRoomStore(s => s.fetchAudience);
  const me = useSessionStore(s => s.session?.userId);
  const [data, setData] = useState<AudienceList | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!visible) return;
    let alive = true;
    void fetchAudience().then(res => {
      if (!alive) return;
      if (res) setData(res);
      else setFailed(true);
    });
    return () => {
      alive = false;
    };
  }, [visible, viewerCount, fetchAudience]);

  const users = data
    ? [
        ...data.users.filter(u => u.userId === me),
        ...data.users.filter(u => u.userId !== me),
      ]
    : [];
  return (
    <BottomSheet visible={visible} onClose={onClose} title="En la sala">
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.xs + 2,
        }}
      >
        <Icon icon={Eye} size={15} color={theme.goldLight} />
        <AppText tone="muted">
          <AppText variant="bodyStrong">{viewerCount}</AppText>{' '}
          {viewerCount === 1 ? 'persona' : 'personas'} en la sala
        </AppText>
      </View>
      {!data ? (
        failed ? (
          <EmptyState message="No se pudo cargar la lista. Intenta de nuevo." />
        ) : (
          <ActivityIndicator color={theme.goldLight} />
        )
      ) : users.length === 0 && data.guests === 0 ? (
        <EmptyState message="Aún no hay nadie más aquí." />
      ) : (
        <Surface padded={false}>
          {users.map(u => (
            <ListItem
              key={u.userId}
              title={u.displayName}
              leading={<Avatar name={u.displayName} size={32} />}
              trailing={
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: space.sm,
                  }}
                >
                  {u.userId === me ? (
                    <Badge
                      text="Tú"
                      color={theme.green}
                      background="rgba(16,212,142,0.2)"
                    />
                  ) : null}
                  <Dot color={theme.green} size={9} ring="transparent" />
                </View>
              }
            />
          ))}
          {data.guests > 0 ? (
            <ListItem
              title={`${data.guests} ${
                data.guests === 1 ? 'invitado' : 'invitados'
              }`}
              subtitle="Viendo sin cuenta"
              leading={<Icon icon={Eye} size={20} color={theme.muted} />}
            />
          ) : null}
        </Surface>
      )}
      {data && data.total > data.users.length ? (
        <AppText variant="caption" tone="faint" align="center">
          Mostrando los primeros {data.users.length}
        </AppText>
      ) : null}
    </BottomSheet>
  );
}
