import { useState } from 'react';
import { Text } from 'react-native';
import { AdminNav } from '@/components/AdminNav';
import { Body, Button, Card, ErrorNote, Field, H2, Loading, Row, Screen, StatusPill, confirm, notify } from '@/components/ui';
import { inviteMember, listMembers, setMemberActive } from '@/lib/api';
import { day } from '@/lib/format';
import { colors, fonts, space } from '@/lib/theme';
import { useData } from '@/lib/useData';

export default function Members() {
  const { data, error, loading, reload } = useData(listMembers);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  async function invite() {
    setBusy(true);
    try {
      await inviteMember(email.trim(), name.trim());
      notify('Invite sent', `${email.trim()} will get an email with a link to join.`);
      setEmail('');
      setName('');
      reload();
    } catch (e) {
      notify('Could not invite', (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function toggle(id: string, active: boolean, who: string) {
    if (!active && !(await confirm(`Deactivate ${who}?`, 'They will be signed out of the vault. Their data is kept and you can reactivate them.'))) return;
    await setMemberActive(id, active);
    reload();
  }

  return (
    <Screen>
      <AdminNav />
      <H2>Invite a customer</H2>
      <Row style={{ alignItems: 'flex-start' }}>
        <Field label="Name" value={name} onChangeText={setName} style={{ flex: 1, minWidth: 180 }} />
        <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" inputMode="email" style={{ flex: 1, minWidth: 220 }} />
      </Row>
      <Button title="Send invite" onPress={invite} busy={busy} disabled={!/\S+@\S+\.\S+/.test(email)} />

      <H2 style={{ marginTop: space(8) }}>Members{data ? ` (${data.length})` : ''}</H2>
      {error ? <ErrorNote message={error} onRetry={reload} /> : null}
      {loading && !data ? <Loading /> : null}
      {data?.map((m) => (
        <Card key={m.id}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={{ fontFamily: fonts.serif, fontSize: 17, color: colors.text }}>{m.name || m.email}</Text>
            <Row>
              {m.role !== 'member' ? <StatusPill text={m.role} /> : null}
              {m.deactivated_at ? <StatusPill text="Deactivated" tone="bad" /> : !m.joined_at ? <StatusPill text="Invited" tone="warn" /> : null}
            </Row>
          </Row>
          <Body muted style={{ fontSize: 14 }}>
            {m.email} · {m.watch_count} watch{m.watch_count === 1 ? '' : 'es'} · {m.joined_at ? `joined ${day(m.joined_at)}` : `invited ${day(m.created_at)}`}
          </Body>
          {m.role === 'member' ? (
            <Button small kind="quiet" title={m.deactivated_at ? 'Reactivate' : 'Deactivate'} onPress={() => toggle(m.id, !!m.deactivated_at, m.name || m.email)}
              style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} />
          ) : null}
        </Card>
      ))}
    </Screen>
  );
}
