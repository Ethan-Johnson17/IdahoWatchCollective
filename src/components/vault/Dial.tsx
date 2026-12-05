import { Image } from 'react-native';
import { StyleSheet, View } from 'react-native';
import { colors } from '@/lib/theme';
import type { Crop } from '@/lib/types';

const DIALS = [
  { face: '#111418', marks: '#e9e4d8', hands: '#e9e4d8' },
  { face: '#16264a', marks: '#e9e4d8', hands: '#f2efe8' },
  { face: '#f1eee6', marks: '#1d2433', hands: '#1d2433' },
  { face: '#1f4a3a', marks: '#efe9da', hands: '#efe9da' },
  { face: '#c9ccd1', marks: '#1d2433', hands: '#1d2433' },
];
// FNV-1a, so similar seeds still land on different dial colors.
const hash = (s: string) => {
  let h = 0x811c9dc5;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
  return h;
};

/** A drawn dial for watches without a photo yet. Colors vary by watch. */
export function DialPlaceholder({ size, seed }: { size: number; seed: string }) {
  const d = DIALS[hash(seed) % DIALS.length];
  const r = size / 2;
  return (
    <View style={{ width: size, height: size, borderRadius: r, backgroundColor: d.face, alignItems: 'center', justifyContent: 'center' }}>
      {Array.from({ length: 12 }).map((_, i) => (
        <View
          key={i}
          style={{
            position: 'absolute', width: i % 3 === 0 ? size * 0.045 : size * 0.025, height: i % 3 === 0 ? size * 0.13 : size * 0.08,
            backgroundColor: d.marks, borderRadius: 2,
            transform: [{ rotate: `${i * 30}deg` }, { translateY: -r * 0.78 }],
          }}
        />
      ))}
      <View style={[styles.hand, { width: size * 0.04, height: r * 0.5, backgroundColor: d.hands, transform: [{ rotate: '-60deg' }, { translateY: -r * 0.22 }] }]} />
      <View style={[styles.hand, { width: size * 0.03, height: r * 0.72, backgroundColor: d.hands, transform: [{ rotate: '48deg' }, { translateY: -r * 0.33 }] }]} />
      <View style={{ width: size * 0.07, height: size * 0.07, borderRadius: size, backgroundColor: d.hands }} />
    </View>
  );
}

/** Shows the round dial crop of a watch photo, filling a circle of `size`. */
export function DialPhoto({ uri, crop, size }: { uri: string; crop: Crop; size: number }) {
  const aspect = crop.aspect ?? 1; // height / width
  const imgW = size / (2 * crop.r);
  const imgH = imgW * aspect;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: colors.navyDeep }}>
      <Image
        source={{ uri }}
        accessibilityIgnoresInvertColors
        style={{ position: 'absolute', width: imgW, height: imgH, left: size / 2 - crop.cx * imgW, top: size / 2 - crop.cy * imgH }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  hand: { position: 'absolute', borderRadius: 3 },
});
