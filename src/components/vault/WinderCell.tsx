import { useEffect, useRef } from 'react';
import { Animated, Easing, Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '@/lib/theme';
import type { Watch } from '@/lib/types';
import { CasedPhoto, DialPlaceholder } from './Dial';

const CELL = require('../../../assets/images/vault/winder.png');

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

  const head = size * 0.917; // matches the rendered cushion
  const label = watch ? [watch.brand, watch.model].filter(Boolean).join(' ') : 'Add a watch';

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={watch ? `Open ${label}` : 'Add a watch'}
      style={({ pressed }) => [{ width: size, alignItems: 'center' }, pressed && { opacity: 0.85 }]}>
      <View style={[styles.box, { width: size, height: size, borderRadius: size * 0.12 }]}>
        <Image source={CELL} style={[StyleSheet.absoluteFill, { width: size, height: size }]} />
        {watch ? (
          <Animated.View
            style={{
              width: head, height: head,
              transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '720deg'] }) }],
            }}>
            {watch.photo?.url ? (
              <CasedPhoto uri={watch.photo.url} crop={watch.photo.crop} size={head} />
            ) : (
              <DialPlaceholder size={head} seed={watch.id + watch.brand} />
            )}
          </Animated.View>
        ) : (
          <View style={[styles.empty, { width: size * 0.42, height: size * 0.42, borderRadius: size }]}>
            <Text style={styles.plus}>+</Text>
          </View>
        )}
      </View>
      <Text numberOfLines={2} style={[styles.label, !watch && { color: colors.steelDark }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOpacity: 0.6, shadowRadius: 12, shadowOffset: { width: 0, height: 8 },
  },
  empty: { borderWidth: 2, borderStyle: 'dashed', borderColor: 'rgba(199,204,212,0.35)', alignItems: 'center', justifyContent: 'center' },
  plus: { color: colors.steelDark, fontSize: 30, fontFamily: fonts.sans, marginTop: -2 },
  label: { marginTop: 8, color: colors.text, fontFamily: fonts.serif, fontSize: 14, lineHeight: 18, textAlign: 'center', height: 36, overflow: 'hidden' },
});
