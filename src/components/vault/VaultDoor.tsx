import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { colors, fonts } from '@/lib/theme';

const native = Platform.OS !== 'web';

/**
 * The closed vault door. Tap once to open: the bolts retract, the handle
 * turns and the door swings out on its left hinge (~1.5 s). A tap during the
 * animation skips to the end. With reduce-motion on, the door simply fades.
 */
export function VaultDoor({ reduceMotion, onOpened }: { reduceMotion: boolean; onOpened: () => void }) {
  const { width, height } = useWindowDimensions();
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
          Animated.timing(bolts, { toValue: 1, duration: 330, easing: Easing.out(Easing.cubic), useNativeDriver: native }),
          Animated.timing(handle, { toValue: 1, duration: 420, easing: Easing.inOut(Easing.cubic), useNativeDriver: native }),
          Animated.parallel([
            Animated.timing(swing, { toValue: 1, duration: 750, easing: Easing.inOut(Easing.cubic), useNativeDriver: native }),
            Animated.timing(fade, { toValue: 0, duration: 250, delay: 550, useNativeDriver: native }),
          ]),
        ]);
    anim.current.start(({ finished }) => finished && finish());
  };

  useEffect(() => () => anim.current?.stop(), []);

  const small = width < 600;
  const emblem = small ? 132 : 168;
  const wheel = small ? 150 : 190;
  const boltCount = height > 700 ? 5 : 4;

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, styles.frame, { opacity: fade }]}
      accessibilityViewIsModal>
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={opening ? 'Skip animation' : 'Open the vault'}>
        <Animated.View
          style={[
            styles.door,
            {
              transformOrigin: 'left center',
              transform: [
                { perspective: 900 },
                { rotateY: swing.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-104deg'] }) },
              ],
            },
          ]}>
          <LinearGradient
            colors={['#21366b', colors.navy, '#0e1a3a']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.panel} />
          <View style={[styles.panel, styles.panelInner]} />

          {/* Hinges on the left edge */}
          <View style={[styles.hinge, { top: '16%' }]} />
          <View style={[styles.hinge, { bottom: '16%' }]} />

          {/* Locking bolts on the right edge, sliding back into the door */}
          <View style={styles.boltColumn} pointerEvents="none">
            {Array.from({ length: boltCount }).map((_, i) => (
              <Animated.View
                key={i}
                style={[styles.bolt, { transform: [{ translateX: bolts.interpolate({ inputRange: [0, 1], outputRange: [0, -34] }) }] }]}>
                <LinearGradient colors={[colors.steelLight, colors.steel, colors.steelDark]} style={StyleSheet.absoluteFill} />
              </Animated.View>
            ))}
          </View>

          <View style={styles.center} pointerEvents="none">
            <Emblem size={emblem} />
            <Animated.View
              style={{
                width: wheel,
                height: wheel,
                marginTop: small ? 28 : 40,
                transform: [{ rotate: handle.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '120deg'] }) }],
              }}>
              <Wheel size={wheel} />
            </Animated.View>
            <Text style={styles.tap}>{opening ? 'Tap to skip' : 'Tap to open'}</Text>
          </View>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

/** Placeholder Collective emblem until the brand mark is supplied. */
function Emblem({ size }: { size: number }) {
  return (
    <View style={[styles.emblem, { width: size, height: size, borderRadius: size / 2 }]}>
      <View style={[styles.emblemInner, { borderRadius: size / 2 }]} />
      <Text style={[styles.emblemSmall, { fontSize: size * 0.085 }]}>IDAHO</Text>
      <Peaks width={size * 0.36} />
      <Text style={[styles.emblemBig, { fontSize: size * 0.15 }]}>WATCH</Text>
      <Text style={[styles.emblemSmall, { fontSize: size * 0.075 }]}>COLLECTIVE</Text>
    </View>
  );
}

function Peaks({ width }: { width: number }) {
  // Two simple mountain peaks drawn with rotated bars.
  const bar = { position: 'absolute' as const, height: 2, backgroundColor: colors.brass, width: width * 0.42, bottom: width * 0.12 };
  return (
    <View style={{ width, height: width * 0.32, marginVertical: 2 }}>
      <View style={[bar, { left: 0, transform: [{ rotate: '-38deg' }] }]} />
      <View style={[bar, { left: width * 0.3, transform: [{ rotate: '38deg' }] }]} />
      <View style={[bar, { left: width * 0.42, width: width * 0.34, bottom: width * 0.09, transform: [{ rotate: '-34deg' }] }]} />
      <View style={[bar, { left: width * 0.64, width: width * 0.34, bottom: width * 0.09, transform: [{ rotate: '34deg' }] }]} />
    </View>
  );
}

/** A three-spoke brushed-steel handle wheel. */
function Wheel({ size }: { size: number }) {
  const hub = size * 0.3;
  const knob = size * 0.13;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {[0, 60, 120].map((deg) => (
        <View key={deg} style={[styles.spoke, { width: size, height: size * 0.07, transform: [{ rotate: `${deg}deg` }] }]}>
          <LinearGradient colors={[colors.steelLight, colors.steel, colors.steelDark]} style={[StyleSheet.absoluteFill, { borderRadius: 99 }]} />
          <View style={[styles.knob, { width: knob, height: knob, borderRadius: knob / 2, left: -knob / 2 + size * 0.035, top: -knob / 2 + size * 0.035 }]} />
          <View style={[styles.knob, { width: knob, height: knob, borderRadius: knob / 2, right: -knob / 2 + size * 0.035, top: -knob / 2 + size * 0.035 }]} />
        </View>
      ))}
      <View style={[styles.hub, { width: hub, height: hub, borderRadius: hub / 2 }]}>
        <LinearGradient colors={[colors.steelLight, colors.steelDark]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={[StyleSheet.absoluteFill, { borderRadius: hub / 2 }]} />
        <View style={{ width: hub * 0.42, height: hub * 0.42, borderRadius: hub, backgroundColor: colors.navy, borderWidth: 2, borderColor: colors.brass }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // No background: as the door swings, the vault interior behind it shows through.
  frame: { padding: 10, zIndex: 10 },
  door: {
    flex: 1, borderRadius: 18, overflow: 'hidden', backfaceVisibility: 'hidden', borderWidth: 2, borderColor: '#2b3f73',
    shadowColor: '#000', shadowOpacity: 0.6, shadowRadius: 24, shadowOffset: { width: 12, height: 0 },
  },
  panel: { position: 'absolute', top: 22, left: 22, right: 22, bottom: 22, borderRadius: 12, borderWidth: 2, borderColor: 'rgba(199,204,212,0.28)' },
  panelInner: { top: 34, left: 34, right: 34, bottom: 34, borderWidth: 1, borderColor: 'rgba(184,151,90,0.35)' },
  hinge: { position: 'absolute', left: -2, width: 16, height: 74, borderRadius: 4, backgroundColor: colors.steelDark, borderWidth: 1, borderColor: colors.steel },
  boltColumn: { position: 'absolute', right: -14, top: 0, bottom: 0, justifyContent: 'space-evenly' },
  bolt: { width: 54, height: 18, borderRadius: 9, overflow: 'hidden', borderWidth: 1, borderColor: '#6f7785' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emblem: { borderWidth: 3, borderColor: colors.brass, alignItems: 'center', justifyContent: 'center', backgroundColor: '#101d40' },
  emblemInner: { position: 'absolute', top: 7, left: 7, right: 7, bottom: 7, borderWidth: 1, borderColor: 'rgba(184,151,90,0.55)' },
  emblemSmall: { fontFamily: fonts.serif, color: colors.brass, letterSpacing: 3 },
  emblemBig: { fontFamily: fonts.serif, color: colors.cream, letterSpacing: 4, fontWeight: '600' },
  spoke: { position: 'absolute', borderRadius: 99, overflow: 'visible' },
  knob: { position: 'absolute', backgroundColor: colors.steel, borderWidth: 1, borderColor: colors.steelDark },
  hub: { alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#6f7785' },
  tap: { marginTop: 36, fontFamily: fonts.serif, fontSize: 18, letterSpacing: 2, color: colors.steel },
});
