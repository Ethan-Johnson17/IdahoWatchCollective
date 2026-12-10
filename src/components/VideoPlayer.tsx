import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '@/lib/theme';

/**
 * On iOS and Android the video opens in the YouTube app (or the browser).
 * Playing inline would need react-native-webview and a development build.
 */
export function VideoPlayer({ url, thumbnail }: { id: string; url: string; thumbnail: string; short?: boolean; start?: number }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Play on YouTube" onPress={() => Linking.openURL(url).catch(() => {})}
      style={({ pressed }) => [styles.frame, pressed && { opacity: 0.85 }]}>
      <Image source={{ uri: thumbnail }} style={styles.thumb} resizeMode="cover" accessibilityIgnoresInvertColors />
      <View style={styles.overlay}>
        <View style={styles.play}><Text style={styles.playIcon}>▶</Text></View>
        <Text style={styles.label}>Play on YouTube</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  frame: { width: '100%', aspectRatio: 16 / 9, backgroundColor: colors.navyDeep, borderRadius: 14, overflow: 'hidden' },
  thumb: { width: '100%', height: '100%' },
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.25)', gap: 8 },
  play: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  playIcon: { color: colors.onPrimary, fontSize: 22, marginLeft: 4 },
  label: { fontFamily: fonts.sans, fontSize: 14, fontWeight: '600', color: colors.text },
});
