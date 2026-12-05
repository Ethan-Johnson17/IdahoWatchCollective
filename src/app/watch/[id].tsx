import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Body, Button, Card, ErrorNote, H1, H2, Label, Loading, Row, Screen, StatusPill, confirm, notify } from '@/components/ui';
import { DialPhoto, DialPlaceholder } from '@/components/vault/Dial';
import { deletePhoto, deleteWatch, getWatch, revealSerial, setPrimaryPhoto } from '@/lib/api';
import { useMember } from '@/lib/auth';
import { day, estimateText, money, statusText } from '@/lib/format';
import { colors, fonts, space } from '@/lib/theme';
import { documentLabels, type WatchPhoto } from '@/lib/types';
import { useData } from '@/lib/useData';

export default function WatchDetail() {
  const member = useMember();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error, loading, reload } = useData(() => getWatch(id), [id]);
  const [serial, setSerial] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  if (loading && !data) return <Loading />;
  if (error || !data) return <Screen><ErrorNote message={error ?? 'Not found'} onRetry={reload} /></Screen>;

  const { watch: w, photos, documents, service, requests, estimate } = data;
  const shown: WatchPhoto | undefined = photos.find((p) => p.id === selected) ?? photos[0];
  const own = w.member_id === member.id;

  async function reveal() {
    try {
      setSerial((await revealSerial(w.id)) ?? '—');
    } catch (e) {
      notify('Could not show the serial', (e as Error).message);
    }
  }

  async function remove() {
    if (!(await confirm('Remove this watch?', `${w.brand} ${w.model} and its photos, papers and service log will be deleted from your vault.`))) return;
    await deleteWatch(w.id, w.member_id);
    router.back();
  }

  async function removePhoto(p: WatchPhoto) {
    if (!(await confirm('Delete this photo?', ''))) return;
    await deletePhoto(p);
    setSelected(null);
    reload();
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: w.brand }} />
      <View style={styles.hero}>
        <View style={styles.ring}>
          {shown?.url ? <DialPhoto uri={shown.url} crop={shown.crop} size={220} /> : <DialPlaceholder size={220} seed={w.id + w.brand} />}
        </View>
      </View>
      {photos.length > 0 ? (
        <ScrollView horizontal contentContainerStyle={{ gap: space(2), paddingVertical: space(3) }}>
          {photos.map((p) => (
            <Pressable key={p.id} onPress={() => setSelected(p.id)} onLongPress={() => removePhoto(p)} accessibilityLabel="Show photo">
              <Image source={{ uri: p.url }} style={[styles.thumb, p.id === shown?.id && { borderColor: colors.text }]} />
            </Pressable>
          ))}
        </ScrollView>
      ) : null}
      <Row style={{ justifyContent: 'center', marginBottom: space(5) }}>
        <Button small kind="quiet" title="Add photo" onPress={() => router.push({ pathname: '/watch/photo', params: { id: w.id } })} />
        {shown && !shown.is_primary ? <Button small kind="quiet" title="Use on winder" onPress={() => setPrimaryPhoto(w.id, shown.id).then(reload)} /> : null}
        {shown ? <Button small kind="quiet" title="Delete photo" onPress={() => removePhoto(shown)} /> : null}
      </Row>

      <H1>{[w.brand, w.model].filter(Boolean).join(' ')}</H1>
      {w.reference ? <Body muted>Ref. {w.reference}</Body> : null}

      <Card style={{ marginTop: space(5), backgroundColor: colors.navy, borderColor: colors.navy }}>
        <Label style={{ color: colors.sage }}>Simmons estimate</Label>
        {estimate ? (
          <>
            <Text style={styles.estimate}>{estimateText(estimate.estimate_low, estimate.estimate_high)}</Text>
            <Body style={{ color: colors.steel, fontSize: 14 }}>Estimated by Simmons, {day(estimate.answered_at)}</Body>
          </>
        ) : (
          <Body style={{ color: colors.steel }}>No estimate yet. Ask Simmons for one: it's free for members.</Body>
        )}
      </Card>

      {own ? (
        <View style={{ gap: space(2.5), marginBottom: space(6) }}>
          <Button title="Request a valuation" onPress={() => router.push({ pathname: '/request', params: { watch: w.id, type: 'valuation' } })} />
          <Button kind="secondary" title="Request a trade-in offer" onPress={() => router.push({ pathname: '/request', params: { watch: w.id, type: 'trade_in' } })} />
          <Button kind="secondary" title="Log service" onPress={() => router.push({ pathname: '/watch/service', params: { id: w.id } })} />
        </View>
      ) : null}

      <H2>Details</H2>
      <Card>
        <Detail label="Serial">
          {!w.has_serial ? (
            <Body muted>Not added</Body>
          ) : serial ? (
            <Pressable onPress={() => setSerial(null)} accessibilityLabel="Hide serial"><Text style={styles.serial}>{serial}</Text></Pressable>
          ) : (
            <Pressable onPress={reveal} accessibilityRole="button"><Text style={styles.reveal}>•••••••  Tap to reveal</Text></Pressable>
          )}
        </Detail>
        <Detail label="Purchased">{w.purchase_date ? day(w.purchase_date) : '—'}{w.purchased_at_simmons ? ' · Simmons' : ''}</Detail>
        {w.price_paid != null ? <Detail label="Price paid">{money(w.price_paid)}</Detail> : null}
        {w.notes ? <Detail label="Notes">{w.notes}</Detail> : null}
        <Button small kind="quiet" title="Edit details" onPress={() => router.push({ pathname: '/watch/new', params: { id: w.id } })} style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} />
      </Card>

      <Row style={{ justifyContent: 'space-between', marginTop: space(4) }}>
        <H2>Service log</H2>
        <Button small kind="quiet" title="Add" onPress={() => router.push({ pathname: '/watch/service', params: { id: w.id } })} />
      </Row>
      {service.length === 0 ? <Body muted style={{ marginBottom: space(4) }}>No service recorded yet.</Body> : null}
      {service.map((s) => (
        <Card key={s.id}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={styles.itemTitle}>{s.type[0].toUpperCase() + s.type.slice(1)}</Text>
            <Body muted style={{ fontSize: 14 }}>{day(s.service_date)}</Body>
          </Row>
          {s.done_by_simmons ? <StatusPill text="Simmons" tone="good" /> : null}
          {s.notes ? <Body style={{ marginTop: space(1.5), fontSize: 15 }}>{s.notes}</Body> : null}
        </Card>
      ))}

      <Row style={{ justifyContent: 'space-between', marginTop: space(4) }}>
        <H2>Paperwork</H2>
        <Button small kind="quiet" title="Add" onPress={() => router.push({ pathname: '/watch/document', params: { id: w.id } })} />
      </Row>
      {documents.length === 0 ? <Body muted style={{ marginBottom: space(4) }}>Box, papers, receipts and warranty cards go here.</Body> : null}
      {documents.map((d) => (
        <Card key={d.id} onPress={d.url ? () => WebBrowser.openBrowserAsync(d.url!) : undefined}>
          <Text style={styles.itemTitle}>{d.title || documentLabels[d.type]}</Text>
          <Body muted style={{ fontSize: 14 }}>
            {documentLabels[d.type]}
            {d.warranty_expires_on ? ` · Warranty until ${day(d.warranty_expires_on)}` : ''}
            {d.url ? ' · Tap to view' : ''}
          </Body>
        </Card>
      ))}

      {requests.length > 0 ? (
        <>
          <H2 style={{ marginTop: space(4) }}>Requests</H2>
          {requests.map((r) => (
            <Card key={r.id}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={styles.itemTitle}>{r.type === 'valuation' ? 'Valuation' : 'Trade-in offer'}</Text>
                <StatusPill {...statusText[r.status]} />
              </Row>
              <Body muted style={{ fontSize: 14 }}>Sent {day(r.created_at)}</Body>
              {r.estimate_low || r.estimate_high ? <Text style={[styles.itemTitle, { marginTop: space(2) }]}>{estimateText(r.estimate_low, r.estimate_high)}</Text> : null}
              {r.staff_reply ? <Body style={{ marginTop: space(1), fontSize: 15 }}>{r.staff_reply}</Body> : null}
            </Card>
          ))}
        </>
      ) : null}

      {own ? <Button kind="danger" title="Remove from vault" onPress={remove} style={{ marginTop: space(8) }} /> : null}
    </Screen>
  );
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ marginBottom: space(3) }}>
      <Label>{label}</Label>
      {typeof children === 'string' || Array.isArray(children) ? <Body>{children}</Body> : children}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 18, paddingVertical: space(8) },
  ring: { padding: 10, borderRadius: 999, backgroundColor: colors.steel },
  thumb: { width: 64, height: 64, borderRadius: 8, borderWidth: 2, borderColor: 'transparent', backgroundColor: colors.line },
  estimate: { fontFamily: fonts.serif, fontSize: 30, color: colors.text, marginVertical: 2 },
  serial: { fontFamily: fonts.sans, fontSize: 17, letterSpacing: 1.5, color: colors.text, fontWeight: '600' },
  reveal: { fontFamily: fonts.sans, fontSize: 16, color: colors.text, fontWeight: '600' },
  itemTitle: { fontFamily: fonts.serif, fontSize: 17, color: colors.text },
});
