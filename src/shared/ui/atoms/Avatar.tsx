import { useState } from 'react';
import { Image, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { AppText } from './AppText';

/** Degradado estable por nombre (como el chat de la web). */
function hue(name: string) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return h;
}

/** Átomo de avatar: foto (si hay y carga) o inicial sobre degradado. */
export function Avatar({
  name,
  size = 32,
  uri,
  ring,
}: {
  name: string;
  size?: number;
  uri?: string | null;
  ring?: string;
}) {
  const h = hue(name);
  const border = ring ? { borderWidth: 2, borderColor: ring } : null;
  // Foto que no cargó (borrada, sin red): se recuerda por URI y se vuelve a la inicial.
  const [failedUri, setFailedUri] = useState<string | null>(null);
  if (uri && uri !== failedUri) {
    return (
      <Image
        source={{ uri }}
        onError={() => setFailedUri(uri)}
        style={[
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: `hsl(${h}, 45%, 30%)`,
          },
          border,
        ]}
      />
    );
  }
  return (
    <LinearGradient
      colors={[`hsl(${h}, 80%, 55%)`, `hsl(${(h + 50) % 360}, 75%, 40%)`]}
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          alignItems: 'center',
          justifyContent: 'center',
        },
        border,
      ]}
    >
      <View>
        <AppText
          color="#fff"
          style={{ fontWeight: '900', fontSize: size * 0.44 }}
        >
          {(name.trim()[0] ?? '?').toUpperCase()}
        </AppText>
      </View>
    </LinearGradient>
  );
}
