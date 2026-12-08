import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '@/lib/theme';

const FRONT = require('../../../assets/images/vault/drawer.png');
const PULL = require('../../../assets/images/vault/pull.png');

export type DrawerKey = 'box_and_papers' | 'receipt' | 'warranty_card' | 'service_record';
export const DRAWERS: { key: DrawerKey; label: string }[] = [
  { key: 'box_and_papers', label: 'Box & papers' },
  { key: 'receipt', label: 'Receipts' },
  { key: 'warranty_card', label: 'Warranty cards' },
  { key: 'service_record', label: 'Service records' },
];

/** The vault's drawers, holding each watch's paperwork. */
export function Drawers({ counts, columns, onOpen }: { counts: Record<DrawerKey, number>; columns: number; onOpen: (k: DrawerKey) => void }) {
  return (
    <View style={styles.cabinet}>
      {DRAWERS.map((d) => (
        <Pressable
          key={d.key}
          onPress={() => onOpen(d.key)}
          accessibilityRole="button"
          accessibilityLabel={`${d.label}, ${counts[d.key]} items`}
          style={({ pressed }) => [styles.drawer, { width: columns >= 4 ? '24.2%' : '48.8%' }, pressed && { transform: [{ translateY: 3 }] }]}>
          <Image source={FRONT} resizeMode="stretch" style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]} />
          <Text style={styles.label}>{d.label}</Text>
          <Image source={PULL} style={styles.pull} />
          <Text style={styles.count}>{counts[d.key] === 0 ? 'Empty' : `${counts[d.key]} item${counts[d.key] === 1 ? '' : 's'}`}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  cabinet: {
    flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10,
    backgroundColor: '#121213', borderRadius: 12, padding: 10, borderWidth: 1, borderColor: '#3a3a40',
  },
  drawer: { height: 104, alignItems: 'center', justifyContent: 'center', paddingVertical: 8 },
  label: {
    color: colors.text, fontFamily: fonts.serif, fontSize: 15, letterSpacing: 0.5,
    textShadowColor: 'rgba(0,0,0,0.7)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2,
  },
  pull: { width: 84, height: 28, marginVertical: 2 },
  count: {
    color: '#e3d3c8', fontFamily: fonts.sans, fontSize: 12,
    textShadowColor: 'rgba(0,0,0,0.7)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2,
  },
});
