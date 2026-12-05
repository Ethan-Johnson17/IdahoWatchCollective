import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Body, Button, Chips, ErrorNote, Field, Screen, YesNo } from '@/components/ui';
import { createRequest, getWatch } from '@/lib/api';
import { useMember } from '@/lib/auth';
import { watchName } from '@/lib/format';
import { space } from '@/lib/theme';
import type { RequestType } from '@/lib/types';
import { useData } from '@/lib/useData';

const CONDITIONS = ['Like new', 'Excellent', 'Good', 'Worn', 'Needs service'];

/** Request a valuation or a trade-in offer on a watch. */
export default function RequestScreen() {
  const member = useMember();
  const { watch: watchId, type } = useLocalSearchParams<{ watch: string; type: RequestType }>();
  const { data } = useData(() => getWatch(watchId), [watchId]);
  const [condition, setCondition] = useState<string | null>(null);
  const [box, setBox] = useState<boolean | null>(null);
  const [papers, setPapers] = useState<boolean | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const kind = type === 'trade_in' ? 'trade-in offer' : 'valuation';

  async function send() {
    setBusy(true);
    try {
      await createRequest({ member_id: member.id, watch_id: watchId, type, condition: condition ?? '', has_box: box, has_papers: papers, member_note: note.trim() });
      setSent(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Sent' }} />
        <Body style={{ fontSize: 18, marginBottom: space(3) }}>Your {kind} request is with our store manager.</Body>
        <Body muted style={{ marginBottom: space(6) }}>Expect a reply within 5 business days. We'll email you, and the answer will show on this watch.</Body>
        <Button title="Done" onPress={() => router.back()} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: type === 'trade_in' ? 'Trade-in offer' : 'Valuation' }} />
      {data ? <Body muted style={{ marginBottom: space(5) }}>For your {watchName(data.watch)}{data.watch.reference ? ` (${data.watch.reference})` : ''}.</Body> : null}
      <Chips label="Condition" value={condition} onChange={setCondition} options={CONDITIONS.map((c) => ({ value: c, label: c }))} />
      <YesNo label="Do you have the box?" value={box} onChange={setBox} />
      <YesNo label="Do you have the papers?" value={papers} onChange={setPapers} />
      <Field label="Anything else? (optional)" value={note} onChangeText={setNote} multiline placeholder="Scratches, service history, what you're hoping to trade toward" />
      {data && data.photos.length === 0 ? (
        <Body muted style={{ marginBottom: space(4), fontSize: 14 }}>Tip: adding photos to the watch first helps us give a closer {kind}.</Body>
      ) : null}
      {error ? <ErrorNote message={error} /> : null}
      <Button title={`Send ${kind} request`} onPress={send} busy={busy} disabled={!condition} />
      <Body muted style={{ marginTop: space(3), textAlign: 'center', fontSize: 14 }}>Our store manager usually replies within 3–5 business days.</Body>
    </Screen>
  );
}
