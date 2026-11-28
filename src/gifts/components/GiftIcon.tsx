import { useId } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Polygon,
  Rect,
  Stop,
} from 'react-native-svg';
import { artOf, type GiftArt } from '../catalog';

/**
 * Dibujo de un regalo del mundo del ludo (dados, fichas, casilla segura, tablero…) en SVG, sin
 * imágenes: se ve nítido en la grilla (≈46 px), en el aviso del chat y a pantalla completa.
 */
export function GiftIcon({ giftId, size }: { giftId: string; size: number }) {
  const { art } = artOf(giftId);
  return (
    <View style={{ width: size, height: size }} pointerEvents="none">
      <Art art={art} size={size} />
    </View>
  );
}

function Art({ art, size }: { art: GiftArt; size: number }) {
  const uid = useId().replace(/:/g, '');
  switch (art.kind) {
    case 'emoji':
      return (
        <View style={styles.center}>
          <Text
            style={{ fontSize: size * 0.74, lineHeight: size * 0.95 }}
            allowFontScaling={false}
          >
            {art.emoji}
          </Text>
        </View>
      );
    case 'dice':
      return (
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <DieDefs uid={uid} />
          {art.count === 2 ? (
            <>
              <Die uid={uid} x={36} y={44} r={-14} s={0.62} pips={6} />
              <Die uid={uid} x={64} y={58} r={12} s={0.62} pips={6} />
            </>
          ) : (
            <Die uid={uid} x={50} y={50} r={-8} s={0.9} pips={5} />
          )}
        </Svg>
      );
    case 'rain':
      return (
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <DieDefs uid={uid} />
          <Die uid={uid} x={28} y={32} r={-22} s={0.42} pips={3} />
          <Die uid={uid} x={72} y={28} r={18} s={0.38} pips={6} />
          <Die uid={uid} x={50} y={66} r={6} s={0.55} pips={5} />
          <Circle cx={18} cy={70} r={3} fill="#c084fc" />
          <Circle cx={84} cy={62} r={2.5} fill="#f0abfc" />
          <Circle cx={60} cy={12} r={2} fill="#e9d5ff" />
        </Svg>
      );
    case 'pawn':
      return (
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Defs>
            <LinearGradient id={`p${uid}`} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={art.shine} />
              <Stop offset="0.45" stopColor={art.color} />
              <Stop offset="1" stopColor={art.dark} />
            </LinearGradient>
          </Defs>
          <Ellipse cx={50} cy={86} rx={30} ry={8} fill={art.dark} />
          <Path
            d="M28 85 C30 66 41 58 43 49 L57 49 C59 58 70 66 72 85 Z"
            fill={`url(#p${uid})`}
          />
          <Ellipse cx={50} cy={49} rx={15} ry={5} fill={art.dark} />
          <Circle cx={50} cy={32} r={17} fill={`url(#p${uid})`} />
          <Ellipse cx={44} cy={26} rx={5} ry={7} fill="#ffffff" opacity={0.6} />
          <Ellipse
            cx={38}
            cy={70}
            rx={3}
            ry={8}
            fill="#ffffff"
            opacity={0.35}
          />
        </Svg>
      );
    case 'safe':
      return (
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Defs>
            <LinearGradient id={`s${uid}`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#fff7d6" />
              <Stop offset="1" stopColor="#facc15" />
            </LinearGradient>
          </Defs>
          <Rect
            x={10}
            y={10}
            width={80}
            height={80}
            rx={16}
            fill="#f8fafc"
            stroke="#cbd5e1"
            strokeWidth={3}
          />
          <Polygon
            points={starPoints(50, 52, 34, 15)}
            fill={`url(#s${uid})`}
            stroke="#b45309"
            strokeWidth={2.5}
          />
        </Svg>
      );
    case 'board':
      return (
        <View style={{ width: size, height: size }}>
          <Svg width={size} height={size} viewBox="0 0 100 100">
            <Rect x={6} y={14} width={88} height={82} rx={12} fill="#f8fafc" />
            {[
              { x: 10, y: 18, c: '#ef4444' },
              { x: 58, y: 18, c: '#22c55e' },
              { x: 10, y: 60, c: '#3b82f6' },
              { x: 58, y: 60, c: '#facc15' },
            ].map(q => (
              <G key={q.c}>
                <Rect
                  x={q.x}
                  y={q.y}
                  width={32}
                  height={32}
                  rx={7}
                  fill={q.c}
                />
                <Circle cx={q.x + 16} cy={q.y + 16} r={9} fill="#ffffff" />
                <Circle cx={q.x + 16} cy={q.y + 16} r={4.5} fill={q.c} />
              </G>
            ))}
            <Polygon points="42,46 58,46 50,55" fill="#22c55e" />
            <Polygon points="42,64 58,64 50,55" fill="#facc15" />
            <Polygon points="42,46 42,64 50,55" fill="#ef4444" />
            <Polygon points="58,46 58,64 50,55" fill="#3b82f6" />
          </Svg>
          <Text
            style={[styles.crown, { fontSize: size * 0.38, top: -size * 0.2 }]}
            allowFontScaling={false}
          >
            👑
          </Text>
        </View>
      );
  }
}

function DieDefs({ uid }: { uid: string }) {
  return (
    <Defs>
      <LinearGradient id={`d${uid}`} x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0" stopColor="#ffffff" />
        <Stop offset="1" stopColor="#d4d4d8" />
      </LinearGradient>
    </Defs>
  );
}

const PIPS: Record<number, [number, number][]> = {
  3: [
    [-20, -20],
    [0, 0],
    [20, 20],
  ],
  5: [
    [-20, -20],
    [20, -20],
    [0, 0],
    [-20, 20],
    [20, 20],
  ],
  6: [
    [-20, -22],
    [20, -22],
    [-20, 0],
    [20, 0],
    [-20, 22],
    [20, 22],
  ],
};

/** Dado centrado en (x, y), girado `r` grados y escalado `s` (lado base 80). */
function Die({
  uid,
  x,
  y,
  r,
  s,
  pips,
}: {
  uid: string;
  x: number;
  y: number;
  r: number;
  s: number;
  pips: 3 | 5 | 6;
}) {
  return (
    <G transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
      <Rect x={-40} y={-36} width={80} height={80} rx={18} fill="#a1a1aa" />
      <Rect
        x={-40}
        y={-40}
        width={80}
        height={80}
        rx={18}
        fill={`url(#d${uid})`}
        stroke="#e4e4e7"
        strokeWidth={2}
      />
      {PIPS[pips].map(([px, py]) => (
        <Circle
          key={`${px},${py}`}
          cx={px}
          cy={py}
          r={7.5}
          fill={pips === 6 ? '#dc2626' : '#1e293b'}
        />
      ))}
    </G>
  );
}

function starPoints(cx: number, cy: number, outer: number, inner: number) {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push(
      `${(cx + rad * Math.cos(a)).toFixed(1)},${(
        cy +
        rad * Math.sin(a)
      ).toFixed(1)}`,
    );
  }
  return pts.join(' ');
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  crown: { position: 'absolute', alignSelf: 'center' },
});
