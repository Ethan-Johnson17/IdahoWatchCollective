import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/Icon';
import { colors, fonts } from '@/lib/theme';

export default function TabLayout() {
  // Room for icon + label, plus the home-indicator inset on notched phones.
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.text,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.bg, borderTopColor: colors.line, height: 64 + bottom, paddingTop: 4, paddingBottom: bottom + 4 },
        tabBarLabelStyle: { fontFamily: fonts.sans, fontSize: 12, lineHeight: 16 },
        headerStyle: { backgroundColor: colors.bg },
        headerTitleStyle: { fontFamily: fonts.serif, color: colors.text, fontSize: 20 },
        headerShadowVisible: false,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Vault',
          headerShown: false,
          tabBarIcon: ({ color }) => <Icon ios="lock.fill" md="lock" color={color} />,
        }}
      />
      <Tabs.Screen name="releases" options={{ title: 'Releases', tabBarIcon: ({ color }) => <Icon ios="sparkles" md="new_releases" color={color} /> }} />
      <Tabs.Screen name="events" options={{ title: 'Events', tabBarIcon: ({ color }) => <Icon ios="calendar" md="event" color={color} /> }} />
      <Tabs.Screen name="learn" options={{ title: 'Learn', tabBarIcon: ({ color }) => <Icon ios="book" md="menu_book" color={color} /> }} />
      <Tabs.Screen name="shop" options={{ title: 'Shop', tabBarIcon: ({ color }) => <Icon ios="bag" md="storefront" color={color} /> }} />
    </Tabs>
  );
}
