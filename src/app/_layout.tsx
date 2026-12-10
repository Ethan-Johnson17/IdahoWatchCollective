import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { Loading } from '@/components/ui';
import { AuthProvider, useAuth } from '@/lib/auth';
import { atLeast } from '@/lib/types';
import { colors, fonts } from '@/lib/theme';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = { anchor: '(tabs)' };

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="light" />
      <Gate />
    </AuthProvider>
  );
}

function Gate() {
  const { loading, member } = useAuth();
  if (loading) {
    return <View style={{ flex: 1, backgroundColor: colors.bg }}><Loading /></View>;
  }
  const signedIn = !!member && !member.deactivated_at;
  const staff = signedIn && atLeast(member.role, 'staff');

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.text,
        headerTitleStyle: { fontFamily: fonts.serif, color: colors.text },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.bg },
      }}>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="sign-in" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="watch/new" options={{ title: 'Add a watch' }} />
        <Stack.Screen name="watch/[id]" options={{ title: '' }} />
        <Stack.Screen name="watch/photo" options={{ title: 'Watch photo', presentation: 'modal' }} />
        <Stack.Screen name="watch/service" options={{ title: 'Log service', presentation: 'modal' }} />
        <Stack.Screen name="watch/document" options={{ title: 'Add paperwork', presentation: 'modal' }} />
        <Stack.Screen name="drawer/[type]" options={{ title: '' }} />
        <Stack.Screen name="learn/[slug]" options={{ title: '' }} />
        <Stack.Screen name="learn/video/[id]" options={{ title: '' }} />
        <Stack.Screen name="request" options={{ title: 'Request', presentation: 'modal' }} />
        <Stack.Screen name="reserve" options={{ title: 'Reserve to view', presentation: 'modal' }} />
        <Stack.Screen name="menu" options={{ title: 'Account' }} />
        <Stack.Screen name="requests" options={{ title: 'My requests' }} />
        <Stack.Screen name="wishlist" options={{ title: 'Wishlist' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        <Stack.Protected guard={staff}>
          <Stack.Screen name="admin" options={{ headerShown: false }} />
        </Stack.Protected>
      </Stack.Protected>
    </Stack>
  );
}
