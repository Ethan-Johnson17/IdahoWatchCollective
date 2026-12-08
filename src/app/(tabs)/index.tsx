import { router, useIsFocused } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { ErrorNote } from '@/components/ui';
import { Drawers, type DrawerKey } from '@/components/vault/Drawers';
import { Quilt } from '@/components/vault/Quilt';
import { VaultDoor } from '@/components/vault/VaultDoor';
import { WinderCell } from '@/components/vault/WinderCell';
import { listVaultDocuments, listWatches } from '@/lib/api';
import { useMember } from '@/lib/auth';
import { isDemo } from '@/lib/supabase';
import { colors, fonts, space } from '@/lib/theme';
import { useData } from '@/lib/useData';

// The door animation plays once per session; later visits go straight inside.
const SESSION_KEY = 'iwc.vaultOpened';
// sessionStorage can be missing or throw (private modes, sandboxed frames), so every access is guarded.
function session(): Storage | null {
  try {
    return Platform.OS === 'web' && typeof sessionStorage !== 'undefined' ? sessionStorage : null;
  } catch {
    return null;
  }
}
let openedThisSession = (() => {
  try {
    return session()?.getItem(SESSION_KEY) === '1';
  } catch {
    return false;
  }
})();
function markOpened() {
  openedThisSession = true;
  try {
    session()?.setItem(SESSION_KEY, '1');
  } catch {}
}

export default function Vault() {
  const member = useMember();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const focused = useIsFocused();
  const [open, setOpen] = useState(openedThisSession);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [scrollY, setScrollY] = useState(0);
  const [gridTop, setGridTop] = useState(0);
  const [innerWidth, setInnerWidth] = useState(0);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => sub.remove();
  }, []);

  const watches = useData(() => listWatches(member.id), [member.id]);
  const papers = useData(() => listVaultDocuments(member.id), [member.id]);

  // Five winders across on wide screens, three on a phone.
  const columns = width >= 768 ? 5 : 3;
  // Measured width of the content column (excludes any scrollbar); window width until laid out.
  const contentWidth = (innerWidth || Math.min(width, 1100)) - space(5) * 2;
  const gap = width >= 768 ? space(5) : space(3);
  const cell = Math.floor((contentWidth - gap * (columns - 1)) / columns);
  const rowHeight = cell + 52 + gap;

  const list = watches.data ?? [];
  const slots = useMemo(() => {
    const n = Math.max(list.length + 1, columns * 2);
    return Math.ceil(n / columns) * columns;
  }, [list.length, columns]);
  const bySlot = useMemo(() => {
    // Watches keep their winder slot; any without one fill the gaps in order.
    const out: (typeof list[number] | undefined)[] = Array(slots).fill(undefined);
    const loose: typeof list = [];
    for (const w of list) {
      if (w.winder_slot != null && w.winder_slot < slots && !out[w.winder_slot]) out[w.winder_slot] = w;
      else loose.push(w);
    }
    for (const w of loose) {
      const gap = out.indexOf(undefined);
      if (gap === -1) out.push(w);
      else out[gap] = w;
    }
    return out;
  }, [list, slots]);

  const counts = useMemo(() => {
    const c: Record<DrawerKey, number> = { box_and_papers: 0, receipt: 0, warranty_card: 0, service_record: 0 };
    for (const d of papers.data?.documents ?? []) if (d.type in c) c[d.type as DrawerKey]++;
    c.service_record += papers.data?.service.length ?? 0;
    return c;
  }, [papers.data]);

  const rowVisible = (row: number) => {
    const top = gridTop + row * rowHeight - scrollY;
    return top < height && top + rowHeight > 0;
  };

  return (
    <View style={styles.page}>
      <Quilt />
      <ScrollView
        onScroll={(e) => setScrollY(e.nativeEvent.contentOffset.y)}
        scrollEventThrottle={200}
        contentContainerStyle={{ paddingTop: insets.top + space(4), paddingBottom: space(10) }}>
        <View style={styles.inner} onLayout={(e) => setInnerWidth(e.nativeEvent.layout.width)}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.kicker}>IDAHO WATCH COLLECTIVE</Text>
              <Text style={styles.title}>{member.name ? `${member.name.split(' ')[0]}'s vault` : 'Your vault'}</Text>
              <Text style={styles.sub}>
                {list.length === 0 ? 'Your winders are ready.' : `${list.length} watch${list.length === 1 ? '' : 'es'}`}
                {isDemo ? '  ·  Demo mode, sample data' : ''}
              </Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Account and requests" onPress={() => router.push('/menu')} style={styles.menu}>
              <Icon ios="person.crop.circle" md="account_circle" color={colors.text} size={30} />
            </Pressable>
          </View>

          {watches.error ? <ErrorNote message={watches.error} onRetry={watches.reload} /> : null}

          <View style={[styles.grid, { gap, width: cell * columns + gap * (columns - 1) }]} onLayout={(e) => setGridTop(e.nativeEvent.layout.y)}>
            {bySlot.map((w, i) => (
              <WinderCell
                key={w?.id ?? `empty-${i}`}
                watch={w}
                size={cell}
                index={i}
                active={open && focused && rowVisible(Math.floor(i / columns))}
                reduceMotion={reduceMotion}
                onPress={() => (w ? router.push(`/watch/${w.id}`) : router.push('/watch/new'))}
              />
            ))}
          </View>

          <Text style={[styles.kicker, { marginTop: space(8), marginBottom: space(3) }]}>DRAWERS</Text>
          <Drawers counts={counts} columns={columns === 5 ? 4 : 2} onOpen={(k) => router.push(`/drawer/${k}`)} />
        </View>
      </ScrollView>

      {!open && (
        <VaultDoor
          reduceMotion={reduceMotion}
          onOpened={() => {
            markOpened();
            setOpen(true);
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.quilt },
  inner: { width: '100%', maxWidth: 1100, alignSelf: 'center', paddingHorizontal: space(5) },
  header: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: space(6) },
  kicker: { fontFamily: fonts.sans, fontSize: 12, letterSpacing: 2.5, color: colors.sage },
  title: { fontFamily: fonts.serif, fontSize: 32, color: colors.text, marginTop: 4 },
  sub: { fontFamily: fonts.sans, fontSize: 14, color: colors.steel, marginTop: 4 },
  menu: { padding: space(2), marginRight: -space(2) },
  grid: { flexDirection: 'row', flexWrap: 'wrap', alignSelf: 'center' },
});
