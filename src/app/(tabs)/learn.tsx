import * as WebBrowser from 'expo-web-browser';
import { useMemo } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { Body, Card, Empty, ErrorNote, H2, Loading, Screen } from '@/components/ui';
import { listArticles } from '@/lib/api';
import { colors, fonts, space } from '@/lib/theme';
import type { Article } from '@/lib/types';
import { useData } from '@/lib/useData';

const ORDER = ['Movements', 'Complications', 'Care', 'Buying pre-owned'];

export default function Learn() {
  const { data, error, loading, reload } = useData(listArticles);
  const topics = useMemo(() => {
    const groups = new Map<string, Article[]>();
    for (const a of data ?? []) groups.set(a.topic, [...(groups.get(a.topic) ?? []), a]);
    const rank = (t: string) => (ORDER.indexOf(t) === -1 ? 99 : ORDER.indexOf(t));
    return [...groups.entries()].sort((a, b) => rank(a[0]) - rank(b[0]) || a[0].localeCompare(b[0]));
  }, [data]);

  return (
    <Screen>
      {error ? <ErrorNote message={error} onRetry={reload} /> : null}
      {loading && !data ? <Loading /> : null}
      {data && data.length === 0 ? <Empty title="Articles are on the way" /> : null}
      {topics.map(([topic, articles]) => (
        <View key={topic} style={{ marginBottom: space(6) }}>
          <H2>{topic}</H2>
          {articles.map((a) => (
            <Card key={a.id} onPress={() => WebBrowser.openBrowserAsync(a.url)} style={styles.row}>
              {a.image ? <Image source={{ uri: a.image }} style={styles.thumb} accessibilityIgnoresInvertColors /> : null}
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{a.title}</Text>
                <Body muted numberOfLines={2} style={{ fontSize: 15 }}>{a.excerpt}</Body>
              </View>
            </Card>
          ))}
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space(3), alignItems: 'center' },
  thumb: { width: 72, height: 72, borderRadius: 8, backgroundColor: colors.line },
  title: { fontFamily: fonts.serif, fontSize: 17, color: colors.text, marginBottom: 2 },
});
