import { Stack } from 'expo-router';
import { colors, fonts } from '@/lib/theme';

export default function AdminLayout() {
  return (
    <Stack
      screenOptions={{
        title: 'Staff admin',
        headerStyle: { backgroundColor: colors.cream },
        headerTintColor: colors.navy,
        headerTitleStyle: { fontFamily: fonts.serif, color: colors.ink },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.cream },
        animation: 'none',
      }}
    />
  );
}
