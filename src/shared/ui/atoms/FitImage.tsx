import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { radius as radii } from '@/shared/theme/theme';

/**
 * Átomo de imagen completa: toma la proporción real de la imagen (sin recortarla ni ampliarla).
 * Las muy altas se limitan a `maxHeight` y se ven enteras con franjas a los lados.
 */
export function FitImage({
  uri,
  maxHeight = 340,
  radius = radii.md,
}: {
  uri: string;
  maxHeight?: number;
  radius?: number;
}) {
  const [aspect, setAspect] = useState(16 / 9);
  const [width, setWidth] = useState(0);
  const height = width ? Math.min(width / aspect, maxHeight) : 160;
  return (
    <View
      onLayout={e => setWidth(e.nativeEvent.layout.width)}
      style={[styles.box, { height, borderRadius: radius }]}
    >
      <Image
        source={{ uri }}
        resizeMode="contain"
        style={StyleSheet.absoluteFill}
        onLoad={e => {
          const { width: w, height: h } = e.nativeEvent.source;
          if (w > 0 && h > 0) setAspect(w / h);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    width: '100%',
    overflow: 'hidden',
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
});
