import { useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Body, Button, Label, Screen } from '@/components/ui';
import { VideoCard } from '@/components/VideoCard';
import { VideoPlayer } from '@/components/VideoPlayer';
import { listVideos } from '@/lib/api';
import { day } from '@/lib/format';
import { colors, fonts, space } from '@/lib/theme';
import { useData } from '@/lib/useData';

export default function VideoScreen() {
  const { id, t } = useLocalSearchParams<{ id: string; t?: string }>();
  const { data } = useData(listVideos);
  const [width, setWidth] = useState(0);
  const v = data?.find((x) => x.id === id);
  const url = `https://www.youtube.com/watch?v=${id}`;
  const more = (data ?? []).filter((x) => x.id !== id).slice(0, 4);
  const cols = width >= 520 ? 2 : 1;
  const gap = space(4);
  const cardWidth = cols === 1 ? width : (width - gap) / 2;

  return (
    <Screen style={{ maxWidth: 760 }}>
      <VideoPlayer id={id} url={v?.url ?? url} thumbnail={v?.thumbnail ?? `https://i.ytimg.com/vi/${id}/hqdefault.jpg`}
        short={v?.short} start={Number(t) || 0} />
      {v ? (
        <>
          <Text accessibilityRole="header" style={styles.title}>{v.title}</Text>
          <Text style={styles.meta}>Simmons Fine Jewelry on YouTube · {day(v.published)}</Text>
          {v.summary.split('\n\n').map((p, i) => <Body key={i} style={{ marginBottom: space(3) }}>{p}</Body>)}
        </>
      ) : <View style={{ height: space(4) }} />}
      <Button kind="secondary" title="Watch on YouTube" onPress={() => WebBrowser.openBrowserAsync(v?.url ?? url)} style={{ marginTop: space(2) }} />

      {more.length ? (
        <View style={{ marginTop: space(8) }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
          <Label>More videos</Label>
          <View style={[styles.grid, { gap }]}>
            {width > 0 && more.map((m) => <VideoCard key={m.id} video={m} width={cardWidth} />)}
          </View>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.serif, fontSize: 26, lineHeight: 32, color: colors.text, marginTop: space(5), marginBottom: space(2) },
  meta: { fontFamily: fonts.sans, fontSize: 14, color: colors.muted, marginBottom: space(4) },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
});
