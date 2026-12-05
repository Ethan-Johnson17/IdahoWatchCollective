import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { AdminNav } from '@/components/AdminNav';
import { Body, Button, Card, Empty, ErrorNote, Field, Loading, Row, Screen, StatusPill, notify } from '@/components/ui';
import { answerRequest, listOpenRequests, markInReview } from '@/lib/api';
import { businessDaysSince, day, statusText, watchName } from '@/lib/format';
import { colors, fonts, space } from '@/lib/theme';
import type { WatchRequest } from '@/lib/types';
import { useData } from '@/lib/useData';

/** Valuation and trade-in queue, oldest first. Amber at 3 business days, red at 5. */
export default function RequestsQueue() {
  const { data, error, loading, reload } = useData(listOpenRequests);
  return (
    <Screen>
      <AdminNav />
      {error ? <ErrorNote message={error} onRetry={reload} /> : null}
      {loading && !data ? <Loading /> : null}
      {data && data.length === 0 ? <Empty title="All caught up" body="No open valuation or trade-in requests." /> : null}
      {data?.map((r) => <RequestCard key={r.id} r={r} onDone={reload} />)}
    </Screen>
  );
}

function RequestCard({ r, onDone }: { r: WatchRequest; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [low, setLow] = useState('');
  const [high, setHigh] = useState('');
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const waited = businessDaysSince(r.created_at);
  const tone = waited >= 5 ? colors.red : waited >= 3 ? colors.amber : colors.green;
  const num = (s: string) => (s.trim() ? Number(s.replace(/[$,\s]/g, '')) : null);

  async function send() {
    const l = num(low);
    const h = num(high);
    if ((l != null && isNaN(l)) || (h != null && isNaN(h))) return notify('Estimates should be numbers');
    if (l != null && h != null && l > h) return notify('The low estimate is above the high one');
    setBusy(true);
    try {
      await answerRequest(r.id, { staff_reply: reply.trim(), estimate_low: l, estimate_high: h ?? l });
      onDone();
    } catch (e) {
      notify('Could not send', (e as Error).message);
      setBusy(false);
    }
  }

  return (
    <Card style={{ borderLeftWidth: 5, borderLeftColor: tone }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text style={{ fontFamily: fonts.serif, fontSize: 18, color: colors.text, flexShrink: 1 }}>
          {r.type === 'valuation' ? 'Valuation' : 'Trade-in'} · {r.watch ? watchName(r.watch) : 'Watch'}
        </Text>
        <Text style={{ fontFamily: fonts.sans, fontWeight: '700', color: tone }}>{waited} day{waited === 1 ? '' : 's'} waiting</Text>
      </Row>
      <Body muted style={{ fontSize: 14 }}>
        {r.member?.name || r.member?.email} · sent {day(r.created_at)}{r.watch?.reference ? ` · Ref. ${r.watch.reference}` : ''}
      </Body>
      <Body style={{ fontSize: 15, marginTop: space(2) }}>
        Condition: {r.condition || '—'} · Box: {r.has_box == null ? '—' : r.has_box ? 'yes' : 'no'} · Papers: {r.has_papers == null ? '—' : r.has_papers ? 'yes' : 'no'}
      </Body>
      {r.member_note ? <Body style={{ fontSize: 15, marginTop: space(1) }}>“{r.member_note}”</Body> : null}
      <Row style={{ marginTop: space(3) }}>
        <StatusPill {...statusText[r.status]} />
        <Button small kind="quiet" title="Photos and details" onPress={() => router.push(`/watch/${r.watch_id}`)} />
        {!open ? <Button small title="Reply" onPress={() => { setOpen(true); if (r.status === 'sent') markInReview(r.id); }} /> : null}
      </Row>
      {open ? (
        <View style={{ marginTop: space(4) }}>
          <Row style={{ alignItems: 'flex-start' }}>
            <Field label="Estimate low" value={low} onChangeText={setLow} inputMode="decimal" placeholder="$" style={{ flex: 1, minWidth: 120 }} />
            <Field label="Estimate high" value={high} onChangeText={setHigh} inputMode="decimal" placeholder="$" style={{ flex: 1, minWidth: 120 }} />
          </Row>
          <Field label="Reply to member" value={reply} onChangeText={setReply} multiline placeholder="What drives the number, and the next step" />
          <Button title="Send answer" onPress={send} busy={busy} disabled={!reply.trim() && !low.trim() && !high.trim()} />
          <Body muted style={{ fontSize: 13, marginTop: space(2) }}>The member is emailed and sees this on their watch, as "Estimated by Simmons" with today's date.</Body>
        </View>
      ) : null}
    </Card>
  );
}
