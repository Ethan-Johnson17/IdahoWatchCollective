import { router } from 'expo-router';
import { Text } from 'react-native';
import { Body, Card, H1, Screen } from '@/components/ui';
import { useAuth, useMember } from '@/lib/auth';
import { isDemo } from '@/lib/supabase';
import { colors, fonts, space } from '@/lib/theme';
import { atLeast } from '@/lib/types';

export default function Menu() {
  const member = useMember();
  const { signOut } = useAuth();
  const items: { title: string; body: string; href: Parameters<typeof router.push>[0] }[] = [
    { title: 'My requests', body: 'Valuations, trade-ins and viewing requests', href: '/requests' },
    { title: 'Wishlist', body: 'The watches you are hunting for', href: '/wishlist' },
    { title: 'Settings', body: 'Your details, sign out, delete account', href: '/settings' },
  ];
  if (atLeast(member.role, 'staff')) items.push({ title: 'Staff admin', body: 'Requests queue, reservations, members', href: '/admin' });

  return (
    <Screen>
      <H1>{member.name || member.email}</H1>
      <Body muted style={{ marginBottom: space(6) }}>{member.email}{isDemo ? ' · demo mode' : ''}</Body>
      {items.map((i) => (
        <Card key={i.title} onPress={() => router.push(i.href)}>
          <Text style={{ fontFamily: fonts.serif, fontSize: 18, color: colors.text }}>{i.title}</Text>
          <Body muted style={{ fontSize: 14 }}>{i.body}</Body>
        </Card>
      ))}
      {!isDemo ? (
        <Card onPress={signOut}>
          <Text style={{ fontFamily: fonts.serif, fontSize: 18, color: colors.text }}>Sign out</Text>
        </Card>
      ) : null}
    </Screen>
  );
}
