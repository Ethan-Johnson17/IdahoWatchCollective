import { SymbolView } from 'expo-symbols';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';

type Names = ComponentProps<typeof SymbolView>['name'];

/** One icon from an SF Symbol name (iOS) and a Material Symbol name (Android and web). */
export function Icon({ ios, md, size = 24, color }: { ios: string; md: string; size?: number; color: ColorValue }) {
  return <SymbolView name={{ ios, android: md, web: md } as Names} tintColor={color as string} size={size} />;
}
