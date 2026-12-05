import { router, usePathname } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { useMember } from '@/lib/auth';
import { colors, fonts, space } from '@/lib/theme';
import { atLeast } from '@/lib/types';

const TABS = [
  { href: '/admin', label: 'Requests', min: 'staff' },
  { href: '/admin/reservations', label: 'Reservations', min: 'staff' },
  { href: '/admin/members', label: 'Members', min: 'admin' },
  { href: '/admin/demand', label: 'Wishlist demand', min: 'staff' },
  { href: '/admin/content', label: 'Content', min: 'staff' },
] as const;

export function AdminNav() {
  const member = useMember();
  const path = usePathname();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.bar}>
      {TABS.filter((t) => atLeast(member.role, t.min)).map((t) => {
        const on = path === t.href;
        return (
          <Pressable key={t.href} onPress={() => router.replace(t.href)} style={[styles.tab, on && styles.on]} accessibilityRole="tab" accessibilityState={{ selected: on }}>
            <Text style={[styles.text, on && { color: colors.onPrimary }]}>{t.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  bar: { gap: space(2), paddingBottom: space(5) },
  tab: { paddingVertical: space(2), paddingHorizontal: space(3.5), borderRadius: 99, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface },
  on: { backgroundColor: colors.primary, borderColor: colors.primary },
  text: { fontFamily: fonts.sans, fontSize: 14, color: colors.text, fontWeight: '500' },
});
