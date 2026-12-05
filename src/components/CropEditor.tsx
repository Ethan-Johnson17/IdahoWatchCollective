import { useRef } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import { colors, space } from '@/lib/theme';
import type { Crop } from '@/lib/types';
import { Button, Row } from './ui';
import { DialPhoto } from './vault/Dial';

/** Keeps the circle inside the image. r is a fraction of width; aspect = height / width. */
export function clampCrop(c: Crop): Crop {
  const aspect = c.aspect ?? 1;
  const maxR = 0.5 * Math.min(1, 1 / aspect);
  const r = Math.min(maxR, Math.max(0.06, c.r));
  const rh = r / aspect; // radius as a fraction of height
  return { aspect, r, cx: Math.min(1 - r, Math.max(r, c.cx)), cy: Math.min(1 - rh, Math.max(rh, c.cy)) };
}

export const initialCrop = (width: number, height: number): Crop => {
  const aspect = height / width;
  return clampCrop({ cx: 0.5, cy: 0.5, r: 0.45 * Math.min(1, 1 / aspect), aspect });
};

/** Drag to move the photo, use the buttons to zoom, until the dial fills the circle. */
export function CropEditor({ uri, crop, onChange, size }: { uri: string; crop: Crop; onChange: (c: Crop) => void; size: number }) {
  const start = useRef(crop);
  const latest = useRef(crop);
  latest.current = crop;

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => { start.current = latest.current; },
      onPanResponderMove: (_, g) => {
        const s = start.current;
        const imgW = size / (2 * s.r);
        const imgH = imgW * (s.aspect ?? 1);
        onChange(clampCrop({ ...s, cx: s.cx - g.dx / imgW, cy: s.cy - g.dy / imgH }));
      },
    }),
  ).current;

  const zoom = (f: number) => onChange(clampCrop({ ...crop, r: crop.r * f }));

  return (
    <View style={{ alignItems: 'center' }}>
      <View {...pan.panHandlers} style={[styles.frame, { width: size + 16, height: size + 16, borderRadius: size }]}>
        <DialPhoto uri={uri} crop={crop} size={size} />
      </View>
      <Row style={{ marginTop: space(4), justifyContent: 'center' }}>
        <Button small kind="secondary" title="Zoom out" onPress={() => zoom(1.12)} />
        <Button small kind="secondary" title="Zoom in" onPress={() => zoom(0.89)} />
      </Row>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { padding: 8, backgroundColor: colors.steel, cursor: 'grab' } as object,
});
