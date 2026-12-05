import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Body, Button, Chips, ErrorNote, Field, H2, Screen } from '@/components/ui';
import { createReservation } from '@/lib/api';
import { useMember } from '@/lib/auth';
import { space } from '@/lib/theme';
import { windowLabels, type ReservationWindow } from '@/lib/types';

/** Ask to see an in-store piece. No payment: staff confirm or suggest another time. */
export default function Reserve() {
  const member = useMember();
  const { id, name } = useLocalSearchParams<{ id: string; name: string }>();
  const days = useMemo(() => {
    // The next 12 days the store is open (Sundays skipped). Adjust once store hours are confirmed.
    const out: { value: string; label: string }[] = [];
    const d = new Date();
    while (out.length < 12) {
      d.setDate(d.getDate() + 1);
      if (d.getDay() === 0) continue;
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      out.push({ value: iso, label: d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) });
    }
    return out;
  }, []);
  const [date, setDate] = useState<string | null>(null);
  const [win, setWin] = useState<ReservationWindow | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function send() {
    setBusy(true);
    try {
      await createReservation({ member_id: member.id, wc_product_id: Number(id), product_name: name ?? '', preferred_date: date!, preferred_window: win!, member_note: note.trim() });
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
        <H2>Request sent</H2>
        <Body style={{ marginBottom: space(6) }}>We'll confirm your time to see the {name} by email, or suggest another time if that one doesn't work.</Body>
        <Button title="Done" onPress={() => router.back()} />
      </Screen>
    );
  }
  return (
    <Screen>
      <H2>{name}</H2>
      <Body muted style={{ marginBottom: space(5) }}>Choose when you'd like to come in. Nothing is charged.</Body>
      <Chips label="Day" value={date} onChange={setDate} options={days} />
      <Chips label="Time" value={win} onChange={setWin} options={(Object.keys(windowLabels) as ReservationWindow[]).map((k) => ({ value: k, label: windowLabels[k] }))} />
      <Field label="Note (optional)" value={note} onChangeText={setNote} multiline />
      {error ? <ErrorNote message={error} /> : null}
      <Button title="Request this time" onPress={send} busy={busy} disabled={!date || !win} />
    </Screen>
  );
}
