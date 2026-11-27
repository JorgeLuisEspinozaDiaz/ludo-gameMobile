import { RefreshCw, Tv } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  View,
  type FlatListProps,
  type LayoutChangeEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSessionStore } from '@/auth';
import { LiveRoomScreen } from '@/live-room';
import { useWelcomeStore } from '@/onboarding/store/welcomeStore';
import { nativeApp } from '@/shared/native/nativeApp';
import { space, useTheme } from '@/shared/theme/theme';
import { AppText, Button, Icon } from '@/shared/ui';
import { RoomPreview } from '../components/RoomPreview';
import type { DirectoryRoom } from '../lib/directory';
import { useFeedStore } from '../store/feedStore';

/** Espera tras dejar de deslizar antes de entrar a la sala (no se conecta a cada una al pasar). */
const SETTLE_MS = 400;
const REFRESH_MS = 30_000;
const VIEWABILITY = { itemVisiblePercentThreshold: 60 };

type ViewableChange = Parameters<
  NonNullable<FlatListProps<DirectoryRoom>['onViewableItemsChanged']>
>[0];

/**
 * Inicio de la app: todas las salas, una por pantalla, deslizando de arriba abajo (tipo
 * TikTok). La primera es la que tiene más corazones. Solo la página visible es la sala
 * "activa" (sesión, socket y video); las demás muestran una vista previa liviana.
 */
export function RoomsFeedScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const rooms = useFeedStore(s => s.rooms);
  const status = useFeedStore(s => s.status);
  const error = useFeedStore(s => s.error);
  const focus = useFeedStore(s => s.focus);
  const tenantKey = useSessionStore(s => s.tenantKey);
  const tenantReady = useSessionStore(
    s => !!s.tenant && s.tenant.subdomain === s.tenantKey,
  );
  const [pageHeight, setPageHeight] = useState(0);
  const [visible, setVisible] = useState(0);
  const [enterError, setEnterError] = useState<string | null>(null);
  const [entering, setEntering] = useState(false);
  const [retry, setRetry] = useState(0);
  // Mientras se ve la bienvenida no se entra a ninguna sala (sin video ni audio detrás).
  const welcomeOpen = useWelcomeStore(s => s.status !== 'done');
  const list = useRef<FlatList<DirectoryRoom>>(null);

  useEffect(() => {
    void useFeedStore.getState().load();
    const t = setInterval(
      () => void useFeedStore.getState().refresh(),
      REFRESH_MS,
    );
    return () => clearInterval(t);
  }, []);

  // El splash nativo se va cuando hay algo que mostrar (salas o el aviso de error).
  useEffect(() => {
    if (status !== 'loading') nativeApp.hideSplash();
  }, [status]);

  // Al quedarse en una página, esa sala pasa a ser la activa.
  const visibleKey = rooms[visible]?.subdomain ?? null;
  useEffect(() => {
    setEnterError(null);
    if (welcomeOpen) return;
    if (!visibleKey || visibleKey === useSessionStore.getState().tenantKey) {
      setEntering(false);
      return;
    }
    let alive = true;
    setEntering(true);
    const t = setTimeout(() => {
      void useSessionStore
        .getState()
        .selectTenant(visibleKey)
        .then(err => {
          if (!alive) return; // ya deslizó a otra sala
          setEnterError(err);
          setEntering(false);
        });
    }, SETTLE_MS);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [visibleKey, retry, welcomeOpen]);

  // Enlace ludolive://sala/x o "Mis salas": salta a esa página (una vez, apenas hay lista).
  useEffect(() => {
    if (!focus || !pageHeight || status !== 'ready') return;
    const index = rooms.findIndex(r => r.subdomain === focus.key);
    if (index < 0) return;
    list.current?.scrollToOffset({ offset: index * pageHeight, animated: false });
    setVisible(index);
    useFeedStore.setState({ focus: null });
  }, [focus, pageHeight, status, rooms]);

  const onViewable = useRef(
    ({ viewableItems }: ViewableChange) => {
      const first = viewableItems.find(v => v.isViewable);
      if (first?.index != null) setVisible(first.index);
    },
  ).current;

  const onLayout = (e: LayoutChangeEvent) =>
    setPageHeight(Math.round(e.nativeEvent.layout.height));

  const renderItem = useCallback(
    ({ item, index }: { item: DirectoryRoom; index: number }) => {
      const active =
        index === visible && item.subdomain === tenantKey && tenantReady;
      return (
        <View style={{ height: pageHeight }}>
          {active ? (
            <LiveRoomScreen />
          ) : (
            <RoomPreview
              room={item}
              entering={index === visible && entering}
              error={index === visible ? enterError : null}
              onRetry={
                index === visible && !entering
                  ? () => setRetry(n => n + 1)
                  : undefined
              }
            />
          )}
        </View>
      );
    },
    [visible, tenantKey, tenantReady, pageHeight, enterError, entering],
  );

  if (status === 'loading' || (status === 'ready' && !pageHeight)) {
    return (
      <View
        style={[styles.center, { backgroundColor: theme.night }]}
        onLayout={onLayout}
      >
        <ActivityIndicator color={theme.goldLight} />
        <AppText tone="muted">Buscando salas en vivo…</AppText>
      </View>
    );
  }

  if (status === 'error' || rooms.length === 0) {
    return (
      <View
        style={[styles.center, { backgroundColor: theme.night, padding: space.xl }]}
        onLayout={onLayout}
      >
        <Icon icon={Tv} size={40} color={theme.faint} />
        <AppText variant="subtitle" align="center">
          {status === 'error'
            ? 'No pudimos cargar las salas'
            : 'Aún no hay salas disponibles'}
        </AppText>
        <AppText tone="muted" align="center">
          {status === 'error'
            ? `Revisa tu internet. ${error ?? ''}`
            : 'Vuelve en un rato: aquí verás las salas cuando transmitan.'}
        </AppText>
        <Button
          title="Reintentar"
          icon={RefreshCw}
          fullWidth={false}
          onPress={() => void useFeedStore.getState().load()}
        />
      </View>
    );
  }

  return (
    <View style={[styles.fill, { backgroundColor: theme.night }]} onLayout={onLayout}>
      <FlatList
        ref={list}
        data={rooms}
        keyExtractor={r => r.subdomain}
        renderItem={renderItem}
        extraData={renderItem}
        pagingEnabled
        snapToInterval={pageHeight}
        snapToAlignment="start"
        decelerationRate="fast"
        disableIntervalMomentum
        showsVerticalScrollIndicator={false}
        getItemLayout={(_, index) => ({
          length: pageHeight,
          offset: pageHeight * index,
          index,
        })}
        onViewableItemsChanged={onViewable}
        viewabilityConfig={VIEWABILITY}
        windowSize={3}
        initialNumToRender={1}
        maxToRenderPerBatch={2}
        removeClippedSubviews
        keyboardShouldPersistTaps="handled"
      />
      {rooms.length > 1 ? (
        <PageIndicator
          count={rooms.length}
          index={visible}
          top={insets.top + 80}
          bottom={insets.bottom + 140}
        />
      ) : null}
    </View>
  );
}

/** Barra fina a la derecha: en qué sala del feed estás (como el boceto). */
function PageIndicator({
  count,
  index,
  top,
  bottom,
}: {
  count: number;
  index: number;
  top: number;
  bottom: number;
}) {
  const share = 100 / count;
  return (
    <View pointerEvents="none" style={[styles.track, { top, bottom }]}>
      <View
        style={[
          styles.thumb,
          { top: `${index * share}%`, height: `${share}%` },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  track: {
    position: 'absolute',
    right: 2,
    width: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  thumb: {
    position: 'absolute',
    left: 0,
    right: 0,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.75)',
  },
});
