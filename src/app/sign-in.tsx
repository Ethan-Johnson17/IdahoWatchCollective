import * as Linking from 'expo-linking';
import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { Body, Button, ErrorNote, Field } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { colors, fonts, space } from '@/lib/theme';

/** Sign-in by emailed link. Invite-only: unknown emails don't get an account. */
export default function SignIn() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    setBusy(true);
    setError(null);
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { shouldCreateUser: false, emailRedirectTo: Linking.createURL('/') },
    });
    setBusy(false);
    // Don't reveal whether an email belongs to a member.
    if (error && !/signups not allowed|not found/i.test(error.message)) setError(error.message);
    else setSent(true);
  }

  return (
    <View style={styles.page}>
      <View style={styles.card}>
        <Image source={require('../../assets/images/logo.png')} style={styles.logo} resizeMode="contain" accessibilityLabel="Idaho Watch Collective" />
        <Text style={styles.kicker}>BY SIMMONS FINE JEWELRY</Text>
        {sent ? (
          <>
            <Body style={{ textAlign: 'center', marginTop: space(4) }}>
              If {email.trim()} is on the Collective list, a sign-in link is on its way.
            </Body>
            <Button kind="quiet" title="Use a different email" onPress={() => setSent(false)} style={{ marginTop: space(4) }} />
          </>
        ) : (
          <>
            <Body muted style={{ textAlign: 'center', marginBottom: space(6) }}>
              Membership is by invitation. Enter the email Simmons invited and we'll send you a sign-in link. No password needed.
            </Body>
            <Field
              label="Email"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              inputMode="email"
              onSubmitEditing={send}
              placeholder="you@example.com"
            />
            {error ? <ErrorNote message={error} /> : null}
            <Button title="Email me a sign-in link" onPress={send} busy={busy} disabled={!/\S+@\S+\.\S+/.test(email)} />
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', padding: space(5) },
  card: { width: '100%', maxWidth: 440, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 18, padding: space(8) },
  logo: { width: 200, height: 163, alignSelf: 'center', marginBottom: space(4) },
  kicker: { textAlign: 'center', fontFamily: fonts.sans, fontSize: 12, letterSpacing: 2.5, color: colors.sage, marginBottom: space(6) },
});
