import { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { colors } from '@/lib/theme';

const CELL = 46;

/** Diamond-quilted navy lining (native). The web version uses CSS gradients. */
export function Quilt() {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const onLayout = (e: LayoutChangeEvent) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  const cols = Math.ceil(size.w / CELL) + 1;
  const rows = Math.ceil(size.h / CELL) + 1;
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.quilt, overflow: 'hidden' }]} onLayout={onLayout} pointerEvents="none">
      {size.w > 0 &&
        Array.from({ length: rows * cols }).map((_, i) => {
          const r = Math.floor(i / cols);
          const c = i % cols;
          return (
            <View
              key={i}
              style={{
                position: 'absolute', left: c * CELL - CELL / 2, top: r * CELL - CELL / 2, width: CELL * 0.707, height: CELL * 0.707,
                borderWidth: 1, borderColor: colors.quiltLine, transform: [{ rotate: '45deg' }],
              }}
            />
          );
        })}
    </View>
  );
}
