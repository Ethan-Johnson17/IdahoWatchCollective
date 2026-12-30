import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Body, Button, Chips, ErrorNote, Field, Loading, Screen, YesNo } from '@/components/ui';
import { createWatch, getWatch, updateWatch } from '@/lib/api';
import { useMember } from '@/lib/auth';
import { parseDateInput, toDateInput } from '@/lib/format';
import { space } from '@/lib/theme';

const BRANDS = ['Rolex', 'Omega', 'Tudor', 'Grand Seiko', 'Longines', 'Breitling', 'TAG Heuer', 'Hamilton', 'Seiko'];

/** Add a watch, or edit one with ?id=. */
export default function WatchForm() {
  const member = useMember();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [loading, setLoading] = useState(!!id);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hadSerial, setHadSerial] = useState(false);
  const [f, setF] = useState({
    brand: '', model: '', reference: '', serial: '', purchase_date: '', price_paid: '', purchased_at_simmons: null as boolean | null, notes: '',
  });
  const set = (k: keyof typeof f) => (v: string) => setF((s) => ({ ...s, [k]: v }));

  useEffect(() => {
    if (!id) return;
    getWatch(id).then(({ watch: w }) => {
      setF({
        brand: w.brand, model: w.model, reference: w.reference, serial: '', purchase_date: toDateInput(w.purchase_date),
        price_paid: w.price_paid != null ? String(w.price_paid) : '', purchased_at_simmons: w.purchased_at_simmons, notes: w.notes,
      });
      setHadSerial(w.has_serial);
      setLoading(false);
    }).catch((e) => { setError(e.message); setLoading(false); });
  }, [id]);

  async function save() {
    setError(null);
    const purchase_date = parseDateInput(f.purchase_date);
    if (purchase_date === undefined) return setError('Purchase date should look like 06/14/2023.');
    const price = f.price_paid.replace(/[$,\s]/g, '');
    if (price && !/^\d+(\.\d{1,2})?$/.test(price)) return setError('Price paid should be a number, like 7000.');
    const fields = {
      brand: f.brand.trim(), model: f.model.trim(), reference: f.reference.trim(), purchase_date,
      price_paid: price ? Number(price) : null, purchased_at_simmons: !!f.purchased_at_simmons, notes: f.notes.trim(),
    };
    setBusy(true);
    try {
      if (id) {
        await updateWatch(id, fields, f.serial.trim() ? f.serial : undefined);
        router.back();
      } else {
        const newId = await createWatch({ ...fields, member_id: member.id, serial: f.serial });
        router.replace({ pathname: '/watch/photo', params: { id: newId, first: '1' } });
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <Loading />;
  return (
    <Screen>
      <Stack.Screen options={{ title: id ? 'Edit watch' : 'Add a watch' }} />
      <Chips label="Brand" value={BRANDS.includes(f.brand) ? f.brand : null} onChange={set('brand')} options={BRANDS.map((b) => ({ value: b, label: b }))} />
      <Field label="Or type the brand" value={f.brand} onChangeText={set('brand')} placeholder="Brand" />
      <Field label="Model" value={f.model} onChangeText={set('model')} placeholder="e.g. Speedmaster Professional" />
      <Field label="Reference" value={f.reference} onChangeText={set('reference')} autoCapitalize="characters" placeholder="Usually on the papers or caseback" />
      <Field
        label="Serial number (optional)"
        value={f.serial}
        onChangeText={set('serial')}
        autoCapitalize="characters"
        autoCorrect={false}
        placeholder={hadSerial ? 'Saved. Type a new one to replace it.' : 'Serial number'}
        hint="Stored encrypted. Only you and Simmons staff can see it, and it's hidden until you tap to reveal it."
      />
      <Field label="Purchase date (optional)" value={f.purchase_date} onChangeText={set('purchase_date')} placeholder="MM/DD/YYYY" inputMode="numeric" />
      <Field label="Price paid (optional)" value={f.price_paid} onChangeText={set('price_paid')} placeholder="$" inputMode="decimal" hint="Private to you and Simmons." />
      <YesNo label="Bought at Simmons Fine Jewelry?" value={f.purchased_at_simmons} onChange={(v) => setF((s) => ({ ...s, purchased_at_simmons: v }))} />
      <Field label="Notes" value={f.notes} onChangeText={set('notes')} multiline placeholder="Anything worth remembering" />
      {error ? <ErrorNote message={error} /> : null}
      <Button title={id ? 'Save changes' : 'Next: add a photo'} onPress={save} busy={busy} disabled={!f.brand.trim()} />
      {!id ? <Body muted style={{ marginTop: space(3), textAlign: 'center' }}>You can add papers and service history after.</Body> : null}
    </Screen>
  );
}
