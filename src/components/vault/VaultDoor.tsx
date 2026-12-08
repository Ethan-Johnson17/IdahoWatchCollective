import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Platform, Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { colors, fonts } from '@/lib/theme';

const native = Platform.OS !== 'web';

// Rendered parts (see docs/vault-renders.md). All share one coordinate system,
// in "door units": the door disc has radius 1.
const IMG = {
  frame: require('../../../assets/images/vault/frame.png'), // spans 3.0 units, round opening
  bolts: require('../../../assets/images/vault/bolts.png'), // spans 2.1 units
  door: require('../../../assets/images/vault/door.png'), // spans 2.1 units
  wheel: require('../../../assets/images/vault/wheel.png'), // spans 0.94 units
};
const FRAME_SPAN = 3.0;
const DOOR_SPAN = 2.1;
const WHEEL_SPAN = 0.94;
const WHEEL_DROP = 0.19; // wheel centre sits this far below the door centre
const BG = colors.bg; // the frame image fades to this at its edges

/**
 * The closed vault door. Tap once to open: the bolts retract, the handle
 * turns and the door swings out on its left hinge (~1.5 s). A tap during the
 * animation skips to the end. With reduce-motion on, the door simply fades.
 */
export function VaultDoor({ reduceMotion, onOpened }: { reduceMotion: boolean; onOpened: () => void }) {
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const [opening, setOpening] = useState(false);
  const done = useRef(false);
  const bolts = useRef(new Animated.Value(0)).current;
  const handle = useRef(new Animated.Value(0)).current;
  const swing = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(1)).current;
  const anim = useRef<Animated.CompositeAnimation | null>(null);

  const finish = () => {
    if (done.current) return;
    done.current = true;
    anim.current?.stop();
    onOpened();
  };

  const open = () => {
    if (opening) return finish(); // second tap skips
    setOpening(true);
    anim.current = reduceMotion
      ? Animated.timing(fade, { toValue: 0, duration: 350, useNativeDriver: native })
      : Animated.sequence([
          Animated.timing(handle, { toValue: 1, duration: 520, easing: Easing.inOut(Easing.cubic), useNativeDriver: native }),
          Animated.timing(bolts, { toValue: 1, duration: 300, easing: Easing.out(Easing.cubic), useNativeDriver: native }),
          Animated.parallel([
            Animated.timing(swing, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.cubic), useNativeDriver: native }),
            Animated.timing(fade, { toValue: 0, duration: 260, delay: 580, useNativeDriver: native }),
          ]),
        ]);
    anim.current.start(({ finished }) => finished && finish());
  };

  useEffect(() => () => anim.current?.stop(), []);

  const onLayout = (e: LayoutChangeEvent) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });

  let scene = null;
  if (box) {
    const door = Math.min(box.w * 0.84, box.h * 0.6);
    const unit = door / DOOR_SPAN;
    const frame = unit * FRAME_SPAN;
    const wheel = unit * WHEEL_SPAN;
    const cx = box.w / 2;
    const cy = box.h / 2 - unit * 0.12;
    const left = cx - frame / 2;
    const top = cy - frame / 2;
    // Solid wall around the frame image; only the round opening lets the vault show through.
    const fill = [
      { left: 0, top: 0, right: 0, height: Math.max(0, top) },
      { left: 0, top: top + frame, right: 0, bottom: 0 },
      { left: 0, top, width: Math.max(0, left), height: frame },
      { left: left + frame, top, right: 0, height: frame },
    ];
    scene = (
      <>
        {fill.map((s, i) => (
          <View key={i} style={[styles.abs, s, { backgroundColor: BG }]} />
        ))}
        <Image source={IMG.frame} style={[styles.abs, { left, top, width: frame, height: frame }]} />
        <Animated.Image
          source={IMG.bolts}
          style={[
            styles.abs,
            {
              left: cx - door / 2, top: cy - door / 2, width: door, height: door,
              transform: [{ scale: bolts.interpolate({ inputRange: [0, 1], outputRange: [1, 0.9] }) }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.abs,
            {
              left: cx - door / 2, top: cy - door / 2, width: door, height: door,
              transformOrigin: 'left center',
              transform: [
                { perspective: door * 3 },
                { rotateY: swing.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-104deg'] }) },
              ],
            },
          ]}>
          <Image source={IMG.door} style={[StyleSheet.absoluteFill, { width: door, height: door }]} accessibilityLabel="Idaho Watch Collective vault door" />
          <Animated.Image
            source={IMG.wheel}
            style={[
              styles.abs,
              {
                left: door / 2 - wheel / 2, top: door / 2 + unit * WHEEL_DROP - wheel / 2, width: wheel, height: wheel,
                transform: [{ rotate: handle.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-150deg'] }) }],
              },
            ]}
          />
        </Animated.View>
        <Animated.Text style={[styles.tap, { top: cy + unit * 1.38, opacity: swing.interpolate({ inputRange: [0, 0.2], outputRange: [1, 0], extrapolate: 'clamp' }) }]}>
          {opening ? 'Tap to skip' : 'Tap to open'}
        </Animated.Text>
      </>
    );
  }

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.root, { opacity: fade }]} onLayout={onLayout} accessibilityViewIsModal>
      {!box && <View style={[StyleSheet.absoluteFill, { backgroundColor: BG }]} />}
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={opening ? 'Skip animation' : 'Open the vault'}>
        {scene}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { zIndex: 10, overflow: 'hidden' },
  abs: { position: 'absolute' },
  tap: { position: 'absolute', left: 0, right: 0, textAlign: 'center', fontFamily: fonts.serif, fontSize: 18, letterSpacing: 2, color: colors.steel },
});
