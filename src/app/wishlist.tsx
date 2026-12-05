import { useState } from 'react';
import { Text } from 'react-native';
import { Body, Button, Card, ErrorNote, Field, H2, Row, Screen } from '@/components/ui';
import { addWishlistItem, listWishlist, removeWishlistItem } from '@/lib/api';
import { useMember } from '@/lib/auth';
import { colors, fonts, space } from '@/lib/theme';
import { useData } from '@/lib/useData';

export default function Wishlist() {
  const member = useMember();
  const { data, error, reload } = useData(() => listWishlist(member.id), [member.id]);
  const [f, setF] = useState({ brand: '', model: '', reference: '', notes: '' });
  const [busy, setBusy] = useState(false);

  async function add() {
    setBusy(true);
    await addWishlistItem({ member_id: member.id, brand: f.brand.trim(), model: f.model.trim(), reference: f.reference.trim(), notes: f.notes.trim() });
    setF({ brand: '', model: '', reference: '', notes: '' });
    setBusy(false);
    reload();
  }

  return (
    <Screen>
      <Body muted style={{ marginBottom: space(5) }}>
        Tell Simmons what you're hunting for. Staff see what members are looking for when they buy.
      </Body>
      {error ? <ErrorNote message={error} onRetry={reload} /> : null}
      {data?.map((i) => (
        <Card key={i.id}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={{ fontFamily: fonts.serif, fontSize: 17, color: colors.text, flexShrink: 1 }}>
              {[i.brand, i.model].filter(Boolean).join(' ')}{i.reference ? ` · ${i.reference}` : ''}
            </Text>
            <Button small kind="quiet" title="Remove" onPress={() => removeWishlistItem(i.id).then(reload)} />
          </Row>
          {i.notes ? <Body muted style={{ fontSize: 14 }}>{i.notes}</Body> : null}
        </Card>
      ))}
      <H2 style={{ marginTop: space(4) }}>Add a grail</H2>
      <Field label="Brand" value={f.brand} onChangeText={(v) => setF({ ...f, brand: v })} />
      <Field label="Model" value={f.model} onChangeText={(v) => setF({ ...f, model: v })} />
      <Field label="Reference (optional)" value={f.reference} onChangeText={(v) => setF({ ...f, reference: v })} autoCapitalize="characters" />
      <Field label="Notes (optional)" value={f.notes} onChangeText={(v) => setF({ ...f, notes: v })} placeholder="Dial color, year, budget" />
      <Button title="Add to wishlist" onPress={add} busy={busy} disabled={!f.brand.trim()} />
    </Screen>
  );
}
