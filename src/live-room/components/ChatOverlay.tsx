import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
} from 'react-native';
import Animated, {
  FadeInLeft,
  FadeOut,
  LinearTransition,
} from 'react-native-reanimated';
import { useSessionStore } from '@/auth';
import { absoluteUrl } from '@/shared/config/app.config';
import { space, useTheme } from '@/shared/theme/theme';
import { AppText, Avatar } from '@/shared/ui';
import { useLiveRoomStore } from '../store/liveRoomStore';

/** Chat estilo TikTok sobre el video: últimos 12 mensajes y el aviso "X se unió". */
export function ChatOverlay() {
  const theme = useTheme();
  const tenantKey = useSessionStore(s => s.tenantKey);
  const chat = useLiveRoomStore(s => s.chat);
  const lastJoin = useLiveRoomStore(s => s.lastJoin);
  const messages = useMemo(() => chat.slice(-12), [chat]);
  const ref = useRef<ScrollViewInstance>(null);
  const atBottom = useRef(true);
  // "X se unió": visible 3,5 s (se oculta guardando la hora del ingreso).
  const [hiddenJoinAt, setHiddenJoinAt] = useState<string | null>(null);
  const joinNotice =
    lastJoin && lastJoin.at !== hiddenJoinAt ? lastJoin.displayName : null;

  useEffect(() => {
    if (!lastJoin) return;
    const t = setTimeout(() => setHiddenJoinAt(lastJoin.at), 3500);
    return () => clearTimeout(t);
  }, [lastJoin]);

  useEffect(() => {
    if (atBottom.current)
      requestAnimationFrame(() => ref.current?.scrollToEnd({ animated: true }));
  }, [messages]);

  if (!messages.length && !joinNotice) return null;
  return (
    <View style={styles.wrap} pointerEvents="box-none">
      {joinNotice ? (
        <Animated.View
          key={lastJoin?.at}
          entering={FadeInLeft}
          exiting={FadeOut}
          style={styles.join}
        >
          <AppText variant="bodyStrong" color="#fff" numberOfLines={1}>
            {joinNotice} se unió
          </AppText>
        </Animated.View>
      ) : null}
      <ScrollView
        ref={ref}
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={64}
        onScroll={e => {
          const { layoutMeasurement, contentOffset, contentSize } =
            e.nativeEvent;
          atBottom.current =
            contentSize.height - contentOffset.y - layoutMeasurement.height <
            24;
        }}
      >
        {messages.map(m => {
          const staff =
            m.role === 'ADMIN' ||
            m.role === 'COADMIN' ||
            m.role === 'COORDINATOR';
          return (
            <Animated.View
              key={m.id}
              entering={FadeInLeft.springify().damping(18)}
              layout={LinearTransition}
              style={styles.msg}
            >
              <Avatar
                name={m.displayName}
                uri={absoluteUrl(tenantKey, m.avatarUrl)}
                size={28}
                ring={staff ? theme.goldLight : undefined}
              />
              <View style={styles.texts}>
                <AppText
                  variant="caption"
                  color={staff ? theme.goldLight : '#7dd3fc'}
                  numberOfLines={1}
                  style={styles.shadow}
                >
                  {m.displayName}
                </AppText>
                <AppText variant="body" color="#fff" style={styles.shadow}>
                  {m.text}
                </AppText>
              </View>
            </Animated.View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: space.md, paddingRight: 64, gap: space.xs + 2 },
  join: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderRadius: 999,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    maxWidth: '90%',
  },
  scroll: { maxHeight: 170 },
  msg: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    marginBottom: 7,
    maxWidth: '94%',
  },
  texts: { flexShrink: 1 },
  shadow: { textShadowColor: 'rgba(0,0,0,0.85)', textShadowRadius: 3 },
});
