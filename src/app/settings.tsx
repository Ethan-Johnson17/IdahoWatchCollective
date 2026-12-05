import { useState } from 'react';
import { Body, Button, ErrorNote, Field, H2, Screen, confirm, notify } from '@/components/ui';
import { deleteMyAccount, updateMyProfile } from '@/lib/api';
import { useAuth, useMember } from '@/lib/auth';
import { space } from '@/lib/theme';

export default function Settings() {
  const member = useMember();
  const { refreshMember } = useAuth();
  const [name, setName] = useState(member.name);
  const [phone, setPhone] = useState(member.phone ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setBusy(true);
    try {
      await updateMyProfile(member.id, { name: name.trim(), phone: phone.trim() || null });
      await refreshMember();
      notify('Saved');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function del() {
    const ok = await confirm(
      'Delete your account?',
      'This permanently deletes your vault: every watch, photo, document, service entry, wishlist item and request. It cannot be undone.',
    );
    if (!ok) return;
    try {
      await deleteMyAccount();
    } catch (e) {
      notify('Could not delete your account', (e as Error).message);
    }
  }

  return (
    <Screen>
      <H2>Your details</H2>
      <Field label="Name" value={name} onChangeText={setName} autoComplete="name" />
      <Field label="Phone (optional)" value={phone} onChangeText={setPhone} inputMode="tel" autoComplete="tel" hint="So Simmons can call about a request." />
      <Body muted style={{ marginBottom: space(4) }}>Email: {member.email}. To change it, ask Simmons.</Body>
      {error ? <ErrorNote message={error} /> : null}
      <Button title="Save" onPress={save} busy={busy} />

      <H2 style={{ marginTop: space(10) }}>Delete account</H2>
      <Body muted style={{ marginBottom: space(4) }}>
        Removes your account and everything in your vault. Orders on the Simmons website are not affected.
      </Body>
      <Button kind="danger" title="Delete my account" onPress={del} />
    </Screen>
  );
}
