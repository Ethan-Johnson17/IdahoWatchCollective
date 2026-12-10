import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Fragment } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, space } from '@/lib/theme';
import type { Block, Inline } from '@/lib/types';
import { youtubeId, youtubeStart } from '@/lib/youtube';

const open = (url: string) => {
  // YouTube links (including "Watch at 1:02" timestamps) play in the app's video screen.
  const id = youtubeId(url);
  if (id) router.push({ pathname: '/learn/video/[id]', params: { id, t: String(youtubeStart(url)) } });
  else WebBrowser.openBrowserAsync(url).catch(() => {});
};

function Runs({ inlines }: { inlines: Inline[] }) {
  return (
    <>
      {inlines.map((r, i) => (
        <Text
          key={i}
          onPress={r.href ? () => open(r.href!) : undefined}
          accessibilityRole={r.href ? 'link' : undefined}
          style={[r.bold && styles.bold, r.italic && styles.italic, r.href && styles.link]}>
          {r.text}
        </Text>
      ))}
    </>
  );
}

/** An article's body, laid out for reading on a phone. */
export function ArticleBody({ blocks }: { blocks: Block[] }) {
  return (
    <View>
      {blocks.map((b, i) => {
        switch (b.type) {
          case 'heading':
            return <Text key={i} accessibilityRole="header" style={b.level === 2 ? styles.h2 : styles.h3}>{b.text}</Text>;
          case 'paragraph':
            return <Text key={i} style={styles.p}><Runs inlines={b.inlines} /></Text>;
          case 'quote':
            return <View key={i} style={styles.quote}><Text style={[styles.p, styles.italic, { marginBottom: 0 }]}><Runs inlines={b.inlines} /></Text></View>;
          case 'list':
            return (
              <View key={i} style={styles.list}>
                {b.items.map((item, j) => (
                  <View key={j} style={styles.item}>
                    <Text style={[styles.p, styles.marker]}>{b.ordered ? `${j + 1}.` : '•'}</Text>
                    <Text style={[styles.p, styles.itemText]}><Runs inlines={item} /></Text>
                  </View>
                ))}
              </View>
            );
          case 'table':
            // Stacked, one card per row, so it reads on a narrow screen.
            return (
              <View key={i} style={styles.table}>
                {b.rows.map((row, j) => (
                  <View key={j} style={[styles.tableRow, j > 0 && styles.tableRule]}>
                    {row.map((cell, k) => {
                      const head = b.head[k];
                      if (k === 0 && !head && row.length > 1) return <Text key={k} style={styles.tableLabel}>{cell}</Text>;
                      return (
                        <Text key={k} style={[styles.p, { marginBottom: space(1) }]}>
                          {head ? <Text style={styles.bold}>{head}: </Text> : null}
                          {cell}
                        </Text>
                      );
                    })}
                  </View>
                ))}
              </View>
            );
          case 'video':
            return (
              <Pressable key={i} accessibilityRole="link" onPress={() => open(b.url)}
                style={({ pressed }) => [styles.video, pressed && { opacity: 0.85 }]}>
                <View style={styles.play}><Text style={styles.playIcon}>▶</Text></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.videoTitle}>{b.title ? b.title : 'Watch the video'}</Text>
                  <Text style={styles.videoHost}>{b.title ? `Watch the video · ${hostOf(b.url)}` : hostOf(b.url)}</Text>
                </View>
              </Pressable>
            );
          default:
            return <Fragment key={i} />;
        }
      })}
    </View>
  );
}

function hostOf(url: string) {
  try {
    const h = new URL(url).hostname.replace(/^www\./, '');
    return /youtube\.com$|youtu\.be$/.test(h) ? 'YouTube' : h;
  } catch {
    return url;
  }
}

const styles = StyleSheet.create({
  h2: { fontFamily: fonts.serif, fontSize: 23, lineHeight: 30, color: colors.text, marginTop: space(5), marginBottom: space(2) },
  h3: { fontFamily: fonts.serif, fontSize: 19, lineHeight: 25, color: colors.text, marginTop: space(4), marginBottom: space(1.5) },
  p: { fontFamily: fonts.sans, fontSize: 17, lineHeight: 27, color: colors.text, marginBottom: space(4) },
  bold: { fontWeight: '700' },
  italic: { fontStyle: 'italic' },
  link: { textDecorationLine: 'underline', color: colors.steelLight },
  quote: { borderLeftWidth: 3, borderLeftColor: colors.sage, paddingLeft: space(4), marginBottom: space(4) },
  list: { marginBottom: space(2) },
  item: { flexDirection: 'row', gap: space(2) },
  marker: { width: 22, textAlign: 'right', color: colors.label, marginBottom: space(2) },
  itemText: { flex: 1, marginBottom: space(2) },
  table: { backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.line, paddingHorizontal: space(4), marginBottom: space(4) },
  tableRow: { paddingVertical: space(3) },
  tableRule: { borderTopWidth: 1, borderTopColor: colors.line },
  tableLabel: { fontFamily: fonts.sans, fontSize: 13, fontWeight: '600', letterSpacing: 0.6, textTransform: 'uppercase', color: colors.label, marginBottom: space(1.5) },
  video: { flexDirection: 'row', alignItems: 'center', gap: space(3), backgroundColor: colors.navy, borderRadius: 14, padding: space(4), marginBottom: space(4) },
  play: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  playIcon: { color: colors.onPrimary, fontSize: 16, marginLeft: 3 },
  videoTitle: { fontFamily: fonts.serif, fontSize: 17, color: colors.text },
  videoHost: { fontFamily: fonts.sans, fontSize: 13, color: colors.muted },
});
