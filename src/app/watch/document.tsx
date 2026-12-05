import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Image } from 'react-native';
import { Body, Button, Chips, ErrorNote, Field, Screen } from '@/components/ui';
import { addDocument } from '@/lib/api';
import { useMember } from '@/lib/auth';
import { parseDateInput } from '@/lib/format';
import { pickPhoto, type CleanPhoto } from '@/lib/photos';
import { space } from '@/lib/theme';
import { documentLabels, type DocumentType } from '@/lib/types';

export default function AddDocument() {
  const member = useMember();
  const { id, type: initialType } = useLocalSearchParams<{ id: string; type?: DocumentType }>();
  const [type, setType] = useState<DocumentType | null>(initialType ?? null);
  const [title, setTitle] = useState('');
  const [expires, setExpires] = useState('');
  const [photo, setPhoto] = useState<CleanPhoto | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    const warranty_expires_on = parseDateInput(expires);
    if (warranty_expires_on === undefined) return setError('Expiry date should look like 06/14/2028.');
    setBusy(true);
    try {
      await addDocument(member.id, id, { type: type!, title: title.trim(), warranty_expires_on }, photo ?? undefined);
      router.back();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Chips
        label="Type"
        value={type}
        onChange={setType}
        options={(Object.keys(documentLabels) as DocumentType[]).map((k) => ({ value: k, label: documentLabels[k] }))}
      />
      <Field label="Description (optional)" value={title} onChangeText={setTitle} placeholder="e.g. Original box, inner and outer" />
      {type === 'warranty_card' || type === 'box_and_papers' ? (
        <Field label="Warranty expires (optional)" value={expires} onChangeText={setExpires} placeholder="MM/DD/YYYY" inputMode="numeric"
          hint="We'll use this for warranty reminders later." />
      ) : null}
      {photo ? <Image source={{ uri: photo.uri }} style={{ width: '100%', height: 220, borderRadius: 10, marginBottom: space(3) }} resizeMode="contain" /> : null}
      <Button kind="secondary" title={photo ? 'Choose a different photo' : 'Add a photo of it (optional)'} onPress={() => pickPhoto('library', 2400).then((p) => p && setPhoto(p)).catch((e) => setError(e.message))} />
      <Body muted style={{ fontSize: 13, marginTop: space(2), marginBottom: space(5) }}>Photos are private and location data is removed.</Body>
      {error ? <ErrorNote message={error} /> : null}
      <Button title="Save" onPress={save} busy={busy} disabled={!type} />
    </Screen>
  );
}
