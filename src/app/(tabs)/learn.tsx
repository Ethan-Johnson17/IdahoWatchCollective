import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Body, Card, Empty, ErrorNote, H2, Loading, Screen } from '@/components/ui';
import { listArticles } from '@/lib/api';
import { colors, fonts, space } from '@/lib/theme';
import type { Article } from '@/lib/types';
import { useData } from '@/lib/useData';

const ORDER = ['Movements', 'Complications', 'Care', 'Buying pre-owned'];
const rank = (t: string) => (ORDER.indexOf(t) === -1 ? 99 : ORDER.indexOf(t));
const ALL = 'All';

export default function Learn() {
  const { data, error, loading, reload } = useData(listArticles);
  const [topic, setTopic] = useState(ALL);

  const topics = useMemo(() => {
    const groups = new Map<string, Article[]>();
    for (const a of data ?? []) groups.set(a.topic, [...(groups.get(a.topic) ?? []), a]);
    return [...groups.entries()].sort((a, b) => rank(a[0]) - rank(b[0]) || a[0].localeCompare(b[0]));
  }, [data]);
  const shown = topic === ALL ? topics : topics.filter(([t]) => t === topic);

  return (
    <Screen>
      {error ? <ErrorNote message={error} onRetry={reload} /> : null}
      {loading && !data ? <Loading /> : null}
      {data && data.length === 0 ? <Empty title="Articles are on the way" /> : null}
      {topics.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll} contentContainerStyle={styles.chips}>
          {[ALL, ...topics.map(([t]) => t)].map((t) => {
            const on = t === topic;
            return (
              <Pressable key={t} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => setTopic(t)}
                style={[styles.chip, on && styles.chipOn]}>
                <Text style={[styles.chipText, on && { color: colors.onPrimary }]}>{t}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}
      {shown.map(([t, articles]) => (
        <View key={t} style={{ marginBottom: space(6) }}>
          <H2>{t}</H2>
          {articles.map((a) => <ArticleRow key={a.slug} article={a} />)}
        </View>
      ))}
    </Screen>
  );
}

function ArticleRow({ article: a }: { article: Article }) {
  return (
    <Card onPress={() => router.push({ pathname: '/learn/[slug]', params: { slug: a.slug } })} style={styles.row}>
      {a.image ? <Image source={{ uri: a.image }} style={styles.thumb} accessibilityIgnoresInvertColors /> : null}
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>{a.title}</Text>
        <Body muted numberOfLines={2} style={{ fontSize: 15, lineHeight: 21 }}>{a.excerpt}</Body>
        <Text style={styles.meta}>
          {a.readMinutes} min read{a.source === 'journal' ? ' · The Simmons Journal' : ''}
        </Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  chipsScroll: { marginHorizontal: -space(5), marginBottom: space(5), flexGrow: 0 },
  chips: { flexDirection: 'row', gap: space(2), paddingHorizontal: space(5) },
  chip: { borderWidth: 1, borderColor: colors.line, borderRadius: 999, paddingHorizontal: space(3.5), paddingVertical: space(2) },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontFamily: fonts.sans, fontSize: 14, color: colors.text },
  row: { flexDirection: 'row', gap: space(3), alignItems: 'center' },
  thumb: { width: 72, height: 72, borderRadius: 8, backgroundColor: colors.line },
  title: { fontFamily: fonts.serif, fontSize: 17, lineHeight: 22, color: colors.text, marginBottom: 4 },
  meta: { fontFamily: fonts.sans, fontSize: 13, color: colors.label, marginTop: space(2) },
});
