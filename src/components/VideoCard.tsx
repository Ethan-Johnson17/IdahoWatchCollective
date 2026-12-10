import { router } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { day } from '@/lib/format';
import { colors, fonts, space } from '@/lib/theme';
import type { Video } from '@/lib/types';

/** A video thumbnail and title that opens the video screen. */
export function VideoCard({ video: v, width }: { video: Video; width?: number }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Play ${v.title}`}
      onPress={() => router.push({ pathname: '/learn/video/[id]', params: { id: v.id } })}
      style={({ pressed }) => [{ width }, pressed && { opacity: 0.85 }]}>
      <View style={styles.thumbBox}>
        {/* The navy tile and play mark show while the thumbnail loads, or if it can't. */}
        <View style={styles.play}><Text style={styles.playIcon}>▶</Text></View>
        <Image source={{ uri: v.thumbnail }} style={styles.thumb} resizeMode="cover" accessibilityIgnoresInvertColors />
        {v.short ? <Text style={styles.badge}>SHORT</Text> : null}
      </View>
      <Text numberOfLines={2} style={styles.title}>{v.title}</Text>
      <Text style={styles.meta}>{day(v.published)}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  thumbBox: { width: '100%', aspectRatio: 16 / 9, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.navyDeep, alignItems: 'center', justifyContent: 'center' },
  thumb: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  play: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.navy, alignItems: 'center', justifyContent: 'center' },
  playIcon: { color: colors.text, fontSize: 15, marginLeft: 3 },
  badge: { position: 'absolute', top: 8, left: 8, backgroundColor: 'rgba(0,0,0,0.7)', color: colors.text, fontFamily: fonts.sans, fontSize: 11, fontWeight: '700', letterSpacing: 0.6, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, overflow: 'hidden' },
  title: { fontFamily: fonts.serif, fontSize: 16, lineHeight: 21, color: colors.text, marginTop: space(2), height: 42 },
  meta: { fontFamily: fonts.sans, fontSize: 13, color: colors.label, marginTop: space(1) },
});
