import { Stack } from 'expo-router';
import { colors, fonts } from '@/lib/theme';

export default function AdminLayout() {
  return (
    <Stack
      screenOptions={{
        title: 'Staff admin',
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.text,
        headerTitleStyle: { fontFamily: fonts.serif, color: colors.text },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.bg },
        animation: 'none',
      }}
    />
  );
}
