import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform, useWindowDimensions } from 'react-native';
import { CropEditor, initialCrop } from '@/components/CropEditor';
import { Body, Button, ErrorNote, H2, Row, Screen } from '@/components/ui';
import { addPhoto } from '@/lib/api';
import { useMember } from '@/lib/auth';
import { pickPhoto, type CleanPhoto } from '@/lib/photos';
import { space } from '@/lib/theme';
import type { Crop } from '@/lib/types';

/** Add a photo to a watch and crop the dial for its winder. ?first=1 when coming from "Add a watch". */
export default function PhotoScreen() {
  const member = useMember();
  const { id, first } = useLocalSearchParams<{ id: string; first?: string }>();
  const { width } = useWindowDimensions();
  const [photo, setPhoto] = useState<CleanPhoto | null>(null);
  const [crop, setCrop] = useState<Crop | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const size = Math.min(width - 72, 320);

  const finish = () => (first ? router.replace(`/watch/${id}`) : router.back());

  async function choose(source: 'library' | 'camera') {
    setError(null);
    try {
      const p = await pickPhoto(source);
      if (!p) return;
      setPhoto(p);
      setCrop(initialCrop(p.width, p.height));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function save() {
    if (!photo || !crop) return;
    setBusy(true);
    try {
      await addPhoto(member.id, id, photo, crop);
      finish();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <Screen>
      {!photo ? (
        <>
          <H2>{first ? 'Add a photo of the watch' : 'Add a photo'}</H2>
          <Body muted style={{ marginBottom: space(5) }}>
            A straight-on shot of the dial works best. Location and camera details are removed before the photo is saved.
          </Body>
          <Button title="Choose a photo" onPress={() => choose('library')} />
          {Platform.OS !== 'web' ? <Button kind="secondary" title="Take a photo" onPress={() => choose('camera')} style={{ marginTop: space(3) }} /> : null}
          {first ? <Button kind="quiet" title="Skip for now" onPress={finish} style={{ marginTop: space(3) }} /> : null}
        </>
      ) : (
        <>
          <H2>Fit the dial in the circle</H2>
          <Body muted style={{ marginBottom: space(5) }}>Drag the photo and zoom until the dial fills the circle. This is how it will sit on its winder.</Body>
          {crop ? <CropEditor uri={photo.uri} crop={crop} onChange={setCrop} size={size} /> : null}
          <Row style={{ marginTop: space(6), justifyContent: 'center' }}>
            <Button kind="secondary" title="Different photo" onPress={() => choose('library')} />
            <Button title="Save photo" onPress={save} busy={busy} />
          </Row>
        </>
      )}
      {error ? <ErrorNote message={error} /> : null}
    </Screen>
  );
}
