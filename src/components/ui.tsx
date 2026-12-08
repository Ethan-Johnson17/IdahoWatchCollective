import type { ReactNode } from 'react';
import {
  ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
  type StyleProp, type TextInputProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { colors, fonts, space } from '@/lib/theme';

export function Screen({ children, scroll = true, style }: { children: ReactNode; scroll?: boolean; style?: StyleProp<ViewStyle> }) {
  const inner = <View style={[styles.inner, style]}>{children}</View>;
  return (
    <View style={styles.screen}>
      {scroll ? <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">{inner}</ScrollView> : inner}
    </View>
  );
}

export function H1({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text accessibilityRole="header" style={[styles.h1, style]}>{children}</Text>;
}
export function H2({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text accessibilityRole="header" style={[styles.h2, style]}>{children}</Text>;
}
export function Body({ children, muted, style, numberOfLines }: { children: ReactNode; muted?: boolean; style?: StyleProp<TextStyle>; numberOfLines?: number }) {
  return <Text numberOfLines={numberOfLines} style={[styles.body, muted && { color: colors.muted }, style]}>{children}</Text>;
}
export function Label({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.label, style]}>{children}</Text>;
}

type ButtonProps = {
  title: string;
  onPress?: () => void;
  kind?: 'primary' | 'secondary' | 'quiet' | 'danger';
  disabled?: boolean;
  busy?: boolean;
  style?: StyleProp<ViewStyle>;
  small?: boolean;
};
export function Button({ title, onPress, kind = 'primary', disabled, busy, style, small }: ButtonProps) {
  const k = buttonKinds[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button, small && styles.buttonSmall, { backgroundColor: k.bg, borderColor: k.border },
        (disabled || busy) && { opacity: 0.5 }, pressed && { opacity: 0.8 }, style,
      ]}>
      {busy ? <ActivityIndicator color={k.fg} /> : <Text style={[styles.buttonText, small && { fontSize: 14 }, { color: k.fg }]}>{title}</Text>}
    </Pressable>
  );
}
const buttonKinds = {
  primary: { bg: colors.primary, fg: colors.onPrimary, border: colors.primary },
  secondary: { bg: 'transparent', fg: colors.text, border: colors.text },
  quiet: { bg: 'transparent', fg: colors.text, border: 'transparent' },
  danger: { bg: 'transparent', fg: colors.red, border: colors.red },
};

export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  if (onPress) {
    return (
      <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }, style]}>
        {children}
      </Pressable>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Field({ label, hint, style, ...input }: TextInputProps & { label: string; hint?: string }) {
  return (
    <View style={[{ marginBottom: space(4) }, style as StyleProp<ViewStyle>]}>
      <Label>{label}</Label>
      <TextInput
        placeholderTextColor={colors.steelDark}
        {...input}
        style={[styles.input, input.multiline && { minHeight: 88, textAlignVertical: 'top' }]}
      />
      {hint ? <Body muted style={{ fontSize: 13, marginTop: 4 }}>{hint}</Body> : null}
    </View>
  );
}

export function Chips<T extends string>({ options, value, onChange, label }: {
  options: { value: T; label: string }[]; value: T | null; onChange: (v: T) => void; label?: string;
}) {
  return (
    <View style={{ marginBottom: space(4) }}>
      {label ? <Label>{label}</Label> : null}
      <View style={styles.chips}>
        {options.map((o) => {
          const on = o.value === value;
          return (
            <Pressable
              key={o.value}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              onPress={() => onChange(o.value)}
              style={[styles.chip, on && styles.chipOn]}>
              <Text style={[styles.chipText, on && { color: colors.onPrimary }]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function YesNo({ label, value, onChange }: { label: string; value: boolean | null; onChange: (v: boolean) => void }) {
  return (
    <Chips
      label={label}
      value={value == null ? null : value ? 'yes' : 'no'}
      onChange={(v) => onChange(v === 'yes')}
      options={[{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }]}
    />
  );
}

export function Loading() {
  return <View style={styles.center}><ActivityIndicator color={colors.text} /></View>;
}

export function ErrorNote({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={styles.error}>
      <Body style={{ color: colors.red }}>{message}</Body>
      {onRetry ? <Button small kind="quiet" title="Try again" onPress={onRetry} style={{ alignSelf: 'flex-start', marginTop: 4, paddingHorizontal: 0 }} /> : null}
    </View>
  );
}

export function Empty({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <H2 style={{ textAlign: 'center' }}>{title}</H2>
      {body ? <Body muted style={{ textAlign: 'center', marginTop: space(2) }}>{body}</Body> : null}
      {action ? <View style={{ marginTop: space(4) }}>{action}</View> : null}
    </View>
  );
}

export function StatusPill({ text, tone = 'neutral' }: { text: string; tone?: 'neutral' | 'good' | 'warn' | 'bad' }) {
  const c = { neutral: colors.muted, good: colors.green, warn: colors.amber, bad: colors.red }[tone];
  return (
    <View style={[styles.pill, { borderColor: c }]}>
      <Text style={[styles.pillText, { color: c }]}>{text}</Text>
    </View>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap: space(2), flexWrap: 'wrap' }, style]}>{children}</View>;
}

/** Cross-platform confirm. Alert.alert has no buttons on web. */
export async function confirm(title: string, message: string): Promise<boolean> {
  if (Platform.OS === 'web') return window.confirm(`${title}\n\n${message}`);
  const { Alert } = await import('react-native');
  return new Promise((resolve) =>
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
      { text: 'OK', style: 'destructive', onPress: () => resolve(true) },
    ]),
  );
}
export function notify(title: string, message = '') {
  if (Platform.OS === 'web') return window.alert(message ? `${title}\n\n${message}` : title);
  import('react-native').then(({ Alert }) => Alert.alert(title, message));
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  scroll: { flexGrow: 1 },
  inner: { width: '100%', maxWidth: 760, alignSelf: 'center', padding: space(5), paddingBottom: space(12) },
  h1: { fontFamily: fonts.serif, fontSize: 30, color: colors.text, marginBottom: space(2) },
  h2: { fontFamily: fonts.serif, fontSize: 21, color: colors.text, marginBottom: space(1) },
  body: { fontFamily: fonts.sans, fontSize: 16, lineHeight: 23, color: colors.text },
  label: { fontFamily: fonts.sans, fontSize: 13, fontWeight: '600', letterSpacing: 0.6, textTransform: 'uppercase', color: colors.label, marginBottom: space(1.5) },
  button: { borderWidth: 1.5, borderRadius: 999, paddingVertical: space(3), paddingHorizontal: space(5), alignItems: 'center', justifyContent: 'center', minHeight: 48 },
  buttonSmall: { paddingVertical: space(1.5), paddingHorizontal: space(2.5), minHeight: 36 },
  buttonText: { fontFamily: fonts.sans, fontSize: 16, fontWeight: '600', textAlign: 'center' },
  card: { backgroundColor: colors.surface, borderRadius: 14, padding: space(4), borderWidth: 1, borderColor: colors.line, marginBottom: space(3) },
  input: {
    fontFamily: fonts.sans, fontSize: 16, color: colors.text, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line,
    borderRadius: 10, paddingHorizontal: space(3), paddingVertical: space(3), minHeight: 48,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space(2) },
  chip: { borderWidth: 1.5, borderColor: colors.slate, borderRadius: 999, paddingVertical: space(2), paddingHorizontal: space(3.5), minHeight: 40, justifyContent: 'center' },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontFamily: fonts.sans, fontSize: 15, color: colors.text, fontWeight: '500' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space(10) },
  error: { backgroundColor: '#3a2424', borderRadius: 10, padding: space(3), marginVertical: space(3) },
  empty: { alignItems: 'center', paddingVertical: space(12), paddingHorizontal: space(4) },
  pill: { borderWidth: 1, borderRadius: 999, paddingHorizontal: space(2.5), paddingVertical: 2, alignSelf: 'flex-start' },
  pillText: { fontFamily: fonts.sans, fontSize: 12, fontWeight: '600', letterSpacing: 0.4, textTransform: 'uppercase' },
});
