import {
  Platform,
  requireNativeComponent,
  type NativeSyntheticEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

interface NativeProps {
  asset: string;
  onVideoEnd?: (e: NativeSyntheticEvent<{ ok: boolean }>) => void;
  style?: StyleProp<ViewStyle>;
}

/** Vista nativa (android/.../giftvideo/AlphaVideoManager.kt). Solo Android. */
const NativeAlphaVideo =
  Platform.OS === 'android'
    ? requireNativeComponent<NativeProps>('LudoAlphaVideo')
    : null;

export const alphaVideoSupported = NativeAlphaVideo !== null;

/**
 * Video de regalo con transparencia (MP4 "alpha lado a lado", como AlphaPlayer) que se dibuja
 * encima de todo, con el en vivo visible detrás. `onEnd(ok)`: terminó, o falló (ok = false).
 */
export function AlphaVideo({
  giftId,
  onEnd,
  style,
}: {
  giftId: string;
  onEnd: (ok: boolean) => void;
  style?: StyleProp<ViewStyle>;
}) {
  if (!NativeAlphaVideo) return null;
  return (
    <NativeAlphaVideo
      asset={giftId}
      onVideoEnd={e => onEnd(e.nativeEvent.ok)}
      style={style}
    />
  );
}
