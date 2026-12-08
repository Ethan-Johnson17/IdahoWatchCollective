import { Image, StyleSheet, View } from 'react-native';
import { colors } from '@/lib/theme';
import type { Crop } from '@/lib/types';

// Rendered watch heads (case, dial and strap ends) for watches without a photo yet.
const HEADS = [
  require('../../../assets/images/vault/watch-black.png'),
  require('../../../assets/images/vault/watch-navy.png'),
  require('../../../assets/images/vault/watch-white.png'),
  require('../../../assets/images/vault/watch-green.png'),
  require('../../../assets/images/vault/watch-silver.png'),
];
/** The same case with no dial, laid over a member's own dial photo. */
export const CASE_IMAGE = require('../../../assets/images/vault/case.png');
/** Share of a watch-head image's width taken by the dial opening (slightly over, so no gap shows). */
export const DIAL_SHARE = 0.48;

// FNV-1a, so similar seeds still land on different dials.
const hash = (s: string) => {
  let h = 0x811c9dc5;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
  return h;
};

/** A rendered watch for watches without a photo yet. `size` is the whole head; the dial varies by watch. */
export function DialPlaceholder({ size, seed }: { size: number; seed: string }) {
  return <Image source={HEADS[hash(seed) % HEADS.length]} style={{ width: size, height: size }} accessibilityIgnoresInvertColors />;
}

/** A member's dial photo set into the rendered steel case. `size` is the whole head. */
export function CasedPhoto({ uri, crop, size }: { uri: string; crop: Crop; size: number }) {
  const dial = size * DIAL_SHARE;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <DialPhoto uri={uri} crop={crop} size={dial} />
      <Image source={CASE_IMAGE} style={[StyleSheet.absoluteFill, { width: size, height: size }]} accessibilityIgnoresInvertColors />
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
