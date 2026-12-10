import { createElement } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '@/lib/theme';

/** Plays a YouTube video in the page, using YouTube's privacy-enhanced embed. */
export function VideoPlayer({ id, short, start = 0 }: { id: string; url: string; thumbnail: string; short?: boolean; start?: number }) {
  const src = `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1&playsinline=1${start ? `&start=${start}` : ''}`;
  return (
    <View style={[styles.frame, short ? styles.short : styles.wide]}>
      {createElement('iframe', {
        src,
        title: 'YouTube video',
        allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share',
        allowFullScreen: true,
        referrerPolicy: 'strict-origin-when-cross-origin',
        style: { border: 0, width: '100%', height: '100%', display: 'block' },
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { width: '100%', backgroundColor: colors.navyDeep, borderRadius: 14, overflow: 'hidden', alignSelf: 'center' },
  wide: { aspectRatio: 16 / 9 },
  short: { aspectRatio: 9 / 16, maxWidth: 360 },
});
