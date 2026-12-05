import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '@/lib/theme';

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
          <LinearGradient colors={['#6e4532', colors.mahogany, '#43281c']} style={[StyleSheet.absoluteFill, { borderRadius: 8 }]} />
          <Text style={styles.label}>{d.label}</Text>
          <View style={styles.pull}>
            <LinearGradient colors={[colors.steelLight, colors.steelDark]} style={[StyleSheet.absoluteFill, { borderRadius: 6 }]} />
          </View>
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
  drawer: { height: 96, borderRadius: 8, borderWidth: 1, borderColor: '#7a4b34', alignItems: 'center', justifyContent: 'center', paddingVertical: 8 },
  label: { color: colors.text, fontFamily: fonts.serif, fontSize: 15, letterSpacing: 0.5 },
  pull: { width: 64, height: 12, borderRadius: 6, marginVertical: 8, overflow: 'hidden', borderWidth: 1, borderColor: '#6f7785' },
  count: { color: '#d6c2b5', fontFamily: fonts.sans, fontSize: 12 },
});
