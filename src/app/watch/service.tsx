import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Button, Chips, ErrorNote, Field, Screen, YesNo } from '@/components/ui';
import { addServiceEvent } from '@/lib/api';
import { parseDateInput, toDateInput, todayIso } from '@/lib/format';
import type { ServiceType } from '@/lib/types';

export default function LogService() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [type, setType] = useState<ServiceType | null>(null);
  const [date, setDate] = useState(toDateInput(todayIso()));
  const [bySimmons, setBySimmons] = useState<boolean | null>(null);
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    const service_date = parseDateInput(date);
    if (!service_date) return setError('Date should look like 06/14/2023.');
    setBusy(true);
    try {
      await addServiceEvent({ watch_id: id, service_date, type: type!, done_by_simmons: !!bySimmons, notes: notes.trim() });
      router.back();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Chips
        label="What was done"
        value={type}
        onChange={setType}
        options={[
          { value: 'cleaning', label: 'Cleaning' }, { value: 'battery', label: 'Battery' }, { value: 'overhaul', label: 'Overhaul' },
          { value: 'repair', label: 'Repair' }, { value: 'other', label: 'Other' },
        ]}
      />
      <Field label="Date" value={date} onChangeText={setDate} placeholder="MM/DD/YYYY" inputMode="numeric" />
      <YesNo label="Done by Simmons?" value={bySimmons} onChange={setBySimmons} />
      <Field label="Notes" value={notes} onChangeText={setNotes} multiline placeholder="What the watchmaker did, parts replaced, cost" />
      {error ? <ErrorNote message={error} /> : null}
      <Button title="Save" onPress={save} busy={busy} disabled={!type} />
    </Screen>
  );
}
