import * as Linking from 'expo-linking';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Body, Button, ErrorNote, Field, H1 } from '@/components/ui';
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
        <Text style={styles.kicker}>SIMMONS FINE JEWELRY</Text>
        <H1 style={{ textAlign: 'center' }}>Idaho Watch Collective</H1>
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
  page: { flex: 1, backgroundColor: colors.navyDeep, alignItems: 'center', justifyContent: 'center', padding: space(5) },
  card: { width: '100%', maxWidth: 440, backgroundColor: colors.cream, borderRadius: 18, padding: space(8) },
  kicker: { textAlign: 'center', fontFamily: fonts.sans, fontSize: 12, letterSpacing: 2.5, color: colors.brass, marginBottom: space(2) },
});
