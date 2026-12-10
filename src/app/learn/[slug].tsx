import { router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Image, Linking, StyleSheet, Text, View } from 'react-native';
import { ArticleBody } from '@/components/ArticleBody';
import { Body, Button, Card, ErrorNote, Label, Loading, Screen } from '@/components/ui';
import { relatedVideos } from '@/content/relatedVideos';
import { getArticle, listArticles, listVideos } from '@/lib/api';
import { day } from '@/lib/format';
import { STORE_PHONE } from '@/lib/shop';
import { colors, fonts, space } from '@/lib/theme';
import type { Block } from '@/lib/types';
import { useData } from '@/lib/useData';
import { youtubeId } from '@/lib/youtube';

export default function ArticleScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { data: a, error, loading, reload } = useData(() => getArticle(slug), [slug]);
  const { data: all } = useData(listArticles);
  const related = relatedVideos[slug];
  const { data: videos } = useData(() => (related ? listVideos().catch(() => []) : Promise.resolve([])), [related]);

  if (loading && !a) return <Loading />;
  if (error || !a) return <Screen><ErrorNote message={error ?? 'Not found'} onRetry={reload} /></Screen>;

  // A paired video goes first, unless the article already embeds it.
  const embeds = new Set(a.body.flatMap((b) => (b.type === 'video' ? [youtubeId(b.url)] : [])));
  const lead: Block[] = related && !embeds.has(related)
    ? [{ type: 'video', url: `https://www.youtube.com/watch?v=${related}`, title: videos?.find((v) => v.id === related)?.title }]
    : [];

  const more = (all ?? []).filter((x) => x.slug !== a.slug && x.topic === a.topic).slice(0, 3);

  return (
    <Screen style={{ maxWidth: 680 }}>
      {a.image ? <Image source={{ uri: a.image }} style={styles.hero} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
      <Label>{a.topic}</Label>
      <Text accessibilityRole="header" style={styles.title}>{a.title}</Text>
      <Text style={styles.meta}>
        {a.source === 'journal' ? 'The Simmons Journal' : 'Idaho Watch Collective'} · {day(a.date)} · {a.readMinutes} min read
      </Text>

      <ArticleBody blocks={[...lead, ...a.body]} />

      {a.source === 'journal' && a.url ? (
        <Button kind="secondary" title="Read on the Simmons website" onPress={() => WebBrowser.openBrowserAsync(a.url!)} style={{ marginTop: space(2) }} />
      ) : null}

      <Card style={styles.ask}>
        <Text style={styles.askTitle}>Questions about your watch?</Text>
        <Body muted style={{ marginBottom: space(3) }}>Our team is happy to talk it through, in the store or on the phone.</Body>
        <Button small title={`Call ${STORE_PHONE.display}`} onPress={() => Linking.openURL(STORE_PHONE.tel).catch(() => {})} />
      </Card>

      {more.length ? (
        <View style={{ marginTop: space(4) }}>
          <Label>More on {a.topic.toLowerCase()}</Label>
          {more.map((m) => (
            <Card key={m.slug} onPress={() => router.push({ pathname: '/learn/[slug]', params: { slug: m.slug } })}>
              <Text style={styles.moreTitle}>{m.title}</Text>
              <Text style={styles.meta}>{m.readMinutes} min read</Text>
            </Card>
          ))}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { width: '100%', aspectRatio: 16 / 9, borderRadius: 14, backgroundColor: colors.surface, marginBottom: space(5) },
  title: { fontFamily: fonts.serif, fontSize: 30, lineHeight: 37, color: colors.text, marginBottom: space(2) },
  meta: { fontFamily: fonts.sans, fontSize: 14, color: colors.muted, marginBottom: space(4) },
  ask: { marginTop: space(6), backgroundColor: colors.navyDeep, borderColor: colors.navy },
  askTitle: { fontFamily: fonts.serif, fontSize: 19, color: colors.text, marginBottom: space(1) },
  moreTitle: { fontFamily: fonts.serif, fontSize: 17, lineHeight: 22, color: colors.text, marginBottom: space(1) },
});
