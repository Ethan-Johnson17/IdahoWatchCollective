import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '@/lib/theme';
import type { Watch } from '@/lib/types';
import { DialPhoto, DialPlaceholder } from './Dial';

const native = Platform.OS !== 'web';

type Props = {
  watch?: Watch;
  size: number;
  index: number;
  /** False when the cell is off screen or the vault isn't showing: the winder stops. */
  active: boolean;
  reduceMotion: boolean;
  onPress: () => void;
};

/** One winder: a recessed cushion with the watch turning slowly on it. */
export function WinderCell({ watch, size, index, active, reduceMotion, onPress }: Props) {
  const spin = useRef(new Animated.Value(0)).current;
  const loop = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    if (!watch || !active || reduceMotion) {
      loop.current?.stop();
      return;
    }
    // Two slow turns, then a rest, like a real winder. Staggered so cells don't move in step.
    spin.setValue(0);
    loop.current = Animated.loop(
      Animated.sequence([
        Animated.delay((index % 5) * 900),
        Animated.timing(spin, { toValue: 1, duration: 14000, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
        Animated.delay(5000),
        Animated.timing(spin, { toValue: 0, duration: 0, useNativeDriver: native }),
      ]),
    );
    loop.current.start();
    return () => loop.current?.stop();
  }, [watch, active, reduceMotion, index, spin]);

  const dial = size * 0.6;
  const label = watch ? [watch.brand, watch.model].filter(Boolean).join(' ') : 'Add a watch';

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={watch ? `Open ${label}` : 'Add a watch'}
      style={({ pressed }) => [{ width: size, alignItems: 'center' }, pressed && { opacity: 0.85 }]}>
      <View style={[styles.box, { width: size, height: size, borderRadius: size * 0.08 }]}>
        <LinearGradient colors={['#050a18', '#111c38']} style={[StyleSheet.absoluteFill, { borderRadius: size * 0.08 }]} />
        <View style={[styles.cushion, { width: size * 0.78, height: size * 0.78, borderRadius: size * 0.2 }]}>
          <LinearGradient
            colors={['#2a2f3a', '#16191f']}
            start={{ x: 0.3, y: 0 }}
            end={{ x: 0.7, y: 1 }}
            style={[StyleSheet.absoluteFill, { borderRadius: size * 0.2 }]}
          />
          {watch ? (
            <Animated.View
              style={{
                width: dial + 8, height: dial + 8, borderRadius: dial, padding: 4, backgroundColor: colors.steel,
                transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '720deg'] }) }],
              }}>
              {watch.photo?.url ? (
                <DialPhoto uri={watch.photo.url} crop={watch.photo.crop} size={dial} />
              ) : (
                <DialPlaceholder size={dial} seed={watch.id + watch.brand} />
              )}
            </Animated.View>
          ) : (
            <View style={[styles.empty, { width: dial, height: dial, borderRadius: dial }]}>
              <Text style={styles.plus}>+</Text>
            </View>
          )}
        </View>
      </View>
      <Text numberOfLines={2} style={[styles.label, !watch && { color: colors.steelDark }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#3a4f86',
    shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 10, shadowOffset: { width: 0, height: 6 }, elevation: 6,
  },
  cushion: { alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#3a3f4b' },
  empty: { borderWidth: 2, borderStyle: 'dashed', borderColor: colors.steelDark, alignItems: 'center', justifyContent: 'center' },
  plus: { color: colors.steelDark, fontSize: 30, fontFamily: fonts.sans, marginTop: -2 },
  label: { marginTop: 8, color: colors.cream, fontFamily: fonts.serif, fontSize: 14, textAlign: 'center', minHeight: 36 },
});
