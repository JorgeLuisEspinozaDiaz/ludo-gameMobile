import { BellRing, ChevronRight, Coins, Gift, Trophy } from 'lucide-react-native';
import { useEffect, useRef, useState, type ComponentType } from 'react';
import {
  BackHandler,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {
  Extrapolation,
  FadeOut,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNotificationPermission } from '@/notifications/hooks/useNotificationPermission';
import { nativeApp } from '@/shared/native/nativeApp';
import { PREF_KEYS, preferences } from '@/shared/storage/preferences';
import { mix, radius, space, useTheme } from '@/shared/theme/theme';
import { AppText, Button, Gem } from '@/shared/ui';
import { AlertsArt, ART_SIZE, HeroArt, PlayArt, SwipeArt } from '../components/WelcomeArt';
import { useWelcomeStore } from '../store/welcomeStore';

interface Slide {
  key: string;
  Art: ComponentType;
  kicker: string;
  title: string;
  text: string;
  chips?: { icon: typeof Trophy; label: string }[];
}

const SLIDES: Slide[] = [
  {
    key: 'hello',
    Art: HeroArt,
    kicker: 'BIENVENIDO',
    title: 'Tus salas de Ludo y Bingo, en vivo',
    text: 'Mira las transmisiones de tus salas favoritas, deja tus corazones y juega cada ronda desde tu celular.',
  },
  {
    key: 'swipe',
    Art: SwipeArt,
    kicker: 'DESCUBRE',
    title: 'Desliza para cambiar de sala',
    text: 'Cada sala ocupa toda la pantalla. Desliza hacia arriba para pasar a la siguiente: la que tiene más corazones aparece primero.',
  },
  {
    key: 'play',
    Art: PlayArt,
    kicker: 'JUEGA',
    title: 'Mira gratis, juega con tu PIN',
    text: 'Toca «Jugar» e ingresa el PIN de 6 dígitos que te dio el organizador. ¿No tienes uno? Pide tu acceso desde la app.',
    chips: [
      { icon: Coins, label: 'Compra colores' },
      { icon: Trophy, label: 'Gana rondas' },
      { icon: Gift, label: 'Cobra premios' },
    ],
  },
  {
    key: 'alerts',
    Art: AlertsArt,
    kicker: 'AVISOS',
    title: 'No te pierdas ningún en vivo',
    text: 'Te avisamos cuando tus salas programen un en vivo y apenas empiece, aunque tengas la app cerrada.',
  },
];

/**
 * Bienvenida del primer arranque: 4 pantallas deslizables con ilustraciones animadas y, al
 * final, el permiso de avisos (en su contexto, no como un diálogo suelto). Se ve una sola vez;
 * después la app abre directo en el feed.
 */
export function WelcomeScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const finish = useWelcomeStore(s => s.finish);
  const notifications = useNotificationPermission();
  const scrollX = useSharedValue(0);
  const scroller = useRef<Animated.ScrollView>(null);
  const [index, setIndex] = useState(0);
  const [asking, setAsking] = useState(false);
  const last = index === SLIDES.length - 1;

  // La bienvenida es lo primero que se ve: el splash nativo se va ya.
  useEffect(() => nativeApp.hideSplash(), []);

  const goTo = (i: number) => {
    const next = Math.max(0, Math.min(SLIDES.length - 1, i));
    scroller.current?.scrollTo({ x: next * width, animated: true });
    setIndex(next);
  };

  // Atrás de Android: vuelve a la pantalla anterior (en la primera, sale como siempre).
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (index === 0) return false;
      goTo(index - 1);
      return true;
    });
    return () => sub.remove();
  });

  const onScroll = useAnimatedScrollHandler({
    onScroll: e => {
      scrollX.value = e.contentOffset.x;
    },
  });

  const enableAlerts = async () => {
    if (asking) return;
    setAsking(true);
    // El permiso ya se pidió aquí: el menú no lo vuelve a pedir al entrar a la sala.
    await preferences.set(PREF_KEYS.notificationsAsked, '1');
    await notifications.request().catch(() => undefined);
    setAsking(false);
    finish();
  };

  const alertsOn = notifications.granted;
  const primaryTitle = !last
    ? 'Siguiente'
    : alertsOn
    ? '¡Empezar!'
    : 'Activar avisos';

  return (
    <Animated.View
      exiting={FadeOut.duration(320)}
      style={[StyleSheet.absoluteFill, { backgroundColor: theme.night }]}
    >
      <LinearGradient
        colors={[mix(theme.blue, theme.night, 0.55), theme.night, theme.night]}
        locations={[0, 0.55, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View
        style={[styles.glow, { backgroundColor: theme.neon, top: -120, left: -90 }]}
      />
      <View
        style={[styles.glow, { backgroundColor: theme.gold, bottom: 60, right: -140, opacity: 0.08 }]}
      />

      <View style={[styles.topBar, { paddingTop: insets.top + space.sm }]}>
        <View style={styles.brand}>
          <Gem color="RED" size={22} />
          <AppText variant="subtitle" style={styles.brandText}>
            Ludo<AppText variant="subtitle" tone="gold" style={styles.brandText}>Live</AppText>
          </AppText>
        </View>
        {!last ? (
          <Pressable
            onPress={() => goTo(SLIDES.length - 1)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Saltar la presentación"
          >
            <AppText variant="bodyStrong" tone="muted">
              Saltar
            </AppText>
          </Pressable>
        ) : null}
      </View>

      <Animated.ScrollView
        ref={scroller}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        onMomentumScrollEnd={e =>
          setIndex(Math.round(e.nativeEvent.contentOffset.x / width))
        }
        style={styles.fill}
      >
        {SLIDES.map((s, i) => (
          <SlidePage key={s.key} slide={s} index={i} width={width} scrollX={scrollX} />
        ))}
      </Animated.ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + space.lg }]}>
        <View style={styles.dots} accessibilityLabel={`Pantalla ${index + 1} de ${SLIDES.length}`}>
          {SLIDES.map((s, i) => (
            <Dot key={s.key} index={i} width={width} scrollX={scrollX} />
          ))}
        </View>
        <Button
          title={primaryTitle}
          size="lg"
          icon={last && !alertsOn ? BellRing : undefined}
          trailing={!last ? <ChevronRight size={18} color={theme.onAccent} /> : undefined}
          loading={asking}
          onPress={() => {
            if (!last) goTo(index + 1);
            else if (alertsOn) finish();
            else void enableAlerts();
          }}
        />
        {last && !alertsOn ? (
          <Button title="Ahora no" variant="ghost" onPress={finish} />
        ) : (
          <View style={styles.ghostSpacer} />
        )}
      </View>
    </Animated.View>
  );
}

function SlidePage({
  slide,
  index,
  width,
  scrollX,
}: {
  slide: Slide;
  index: number;
  width: number;
  scrollX: SharedValue<number>;
}) {
  const theme = useTheme();
  const range = [(index - 1) * width, index * width, (index + 1) * width];
  const art = useAnimatedStyle(() => ({
    opacity: interpolate(scrollX.value, range, [0, 1, 0], Extrapolation.CLAMP),
    transform: [
      { translateX: interpolate(scrollX.value, range, [width * 0.35, 0, -width * 0.35], Extrapolation.CLAMP) },
      { scale: interpolate(scrollX.value, range, [0.8, 1, 0.8], Extrapolation.CLAMP) },
    ],
  }));
  const copy = useAnimatedStyle(() => ({
    opacity: interpolate(scrollX.value, range, [0, 1, 0], Extrapolation.CLAMP),
    transform: [
      { translateY: interpolate(scrollX.value, range, [24, 0, 24], Extrapolation.CLAMP) },
    ],
  }));
  const { Art } = slide;
  return (
    <View style={[styles.page, { width }]}>
      <Animated.View style={[styles.artArea, art]}>
        <Art />
      </Animated.View>
      <Animated.View style={[styles.copy, copy]}>
        <AppText variant="label" tone="gold" align="center">
          {slide.kicker}
        </AppText>
        <AppText variant="title" align="center" style={styles.title} accessibilityRole="header">
          {slide.title}
        </AppText>
        <AppText tone="muted" align="center" style={styles.text}>
          {slide.text}
        </AppText>
        {slide.chips ? (
          <View style={styles.chips}>
            {slide.chips.map(c => (
              <View
                key={c.label}
                style={[styles.chip, { borderColor: theme.line, backgroundColor: 'rgba(255,255,255,0.05)' }]}
              >
                <c.icon size={13} color={theme.goldLight} />
                <AppText variant="caption" style={styles.chipText}>
                  {c.label}
                </AppText>
              </View>
            ))}
          </View>
        ) : null}
      </Animated.View>
    </View>
  );
}

function Dot({
  index,
  width,
  scrollX,
}: {
  index: number;
  width: number;
  scrollX: SharedValue<number>;
}) {
  const theme = useTheme();
  const range = [(index - 1) * width, index * width, (index + 1) * width];
  const style = useAnimatedStyle(() => ({
    width: interpolate(scrollX.value, range, [8, 26, 8], Extrapolation.CLAMP),
    opacity: interpolate(scrollX.value, range, [0.35, 1, 0.35], Extrapolation.CLAMP),
  }));
  return <Animated.View style={[styles.dot, { backgroundColor: theme.goldLight }, style]} />;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  glow: {
    position: 'absolute',
    width: 320,
    height: 320,
    borderRadius: 160,
    opacity: 0.14,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.xl,
    paddingBottom: space.sm,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  brandText: { fontWeight: '900', letterSpacing: 0.3 },
  page: { flex: 1, paddingHorizontal: space.xxl },
  artArea: {
    flex: 1,
    minHeight: ART_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: { gap: space.sm, paddingBottom: space.lg },
  title: { fontSize: 26, lineHeight: 32 },
  text: { fontSize: 15, lineHeight: 22 },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: space.xs + 2,
    marginTop: space.sm,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: space.sm + 2,
    paddingVertical: 5,
  },
  chipText: { fontWeight: '700' },
  footer: { paddingHorizontal: space.xl, gap: space.sm },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginBottom: space.md,
  },
  dot: { height: 8, borderRadius: 4 },
  ghostSpacer: { height: 46 },
});
