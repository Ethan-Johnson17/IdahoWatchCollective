import { useState } from 'react';
import { Image, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { colors } from '@/lib/theme';

// A rendered, seamless tile of black quilted leather (two diamonds across).
const TILE = require('../../../assets/images/vault/quilt.png');
const SIZE = 128;

/** The vault's quilted leather lining, tiled to fill the screen behind the winders. */
export function Quilt() {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const onLayout = (e: LayoutChangeEvent) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  const cols = Math.ceil(size.w / SIZE);
  const rows = Math.ceil(size.h / SIZE);
  return (
    <View style={[StyleSheet.absoluteFill, styles.root]} onLayout={onLayout} pointerEvents="none">
      {size.w > 0 &&
        Array.from({ length: rows * cols }).map((_, i) => (
          <Image
            key={i}
            source={TILE}
            style={{ position: 'absolute', left: (i % cols) * SIZE, top: Math.floor(i / cols) * SIZE, width: SIZE, height: SIZE }}
          />
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: colors.quilt, overflow: 'hidden' },
});
