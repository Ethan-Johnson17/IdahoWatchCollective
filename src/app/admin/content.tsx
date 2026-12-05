import * as WebBrowser from 'expo-web-browser';
import { Text } from 'react-native';
import { AdminNav } from '@/components/AdminNav';
import { Body, Card, Screen } from '@/components/ui';
import { colors, fonts, space } from '@/lib/theme';

const WP = (process.env.EXPO_PUBLIC_WP_URL ?? 'https://simmonsfinejewelry.com').replace(/\/$/, '');

const LINKS = [
  { title: 'Add a new arrival', body: 'New product in the "New Arrivals" category. Tag "In store only" for reserve-to-view.', path: '/wp-admin/post-new.php?post_type=product' },
  { title: 'Add swag', body: 'New product in the "Collective Swag" category.', path: '/wp-admin/post-new.php?post_type=product' },
  { title: 'Add an event', body: 'Events from the website calendar appear in the app.', path: '/wp-admin/edit.php?post_type=tribe_events' },
  { title: 'Write an article', body: 'Post in the "Education" category (or one of its topics).', path: '/wp-admin/post-new.php' },
];

/** Content stays in WordPress, where staff already work. The app reads it. */
export default function Content() {
  return (
    <Screen>
      <AdminNav />
      <Body muted style={{ marginBottom: space(4) }}>Releases, events, articles and swag are published on the website. Changes show in the app within a few minutes.</Body>
      {LINKS.map((l) => (
        <Card key={l.title} onPress={() => WebBrowser.openBrowserAsync(WP + l.path)}>
          <Text style={{ fontFamily: fonts.serif, fontSize: 17, color: colors.text }}>{l.title}</Text>
          <Body muted style={{ fontSize: 14 }}>{l.body}</Body>
        </Card>
      ))}
    </Screen>
  );
}
