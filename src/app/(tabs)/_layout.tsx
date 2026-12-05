import { Tabs } from 'expo-router';
import { Icon } from '@/components/Icon';
import { colors, fonts } from '@/lib/theme';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.text,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.bg, borderTopColor: colors.line },
        tabBarLabelStyle: { fontFamily: fonts.sans, fontSize: 12 },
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
