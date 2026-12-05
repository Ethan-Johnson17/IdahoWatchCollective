import { useState } from 'react';
import { Text, View } from 'react-native';
import { AdminNav } from '@/components/AdminNav';
import { Body, Button, Card, Chips, Empty, ErrorNote, Field, Loading, Row, Screen, StatusPill, notify } from '@/components/ui';
import { listOpenReservations, updateReservation } from '@/lib/api';
import { day, parseDateInput, statusText } from '@/lib/format';
import { colors, fonts, space } from '@/lib/theme';
import { windowLabels, type Reservation, type ReservationWindow } from '@/lib/types';
import { useData } from '@/lib/useData';

export default function Reservations() {
  const { data, error, loading, reload } = useData(listOpenReservations);
  return (
    <Screen>
      <AdminNav />
      {error ? <ErrorNote message={error} onRetry={reload} /> : null}
      {loading && !data ? <Loading /> : null}
      {data && data.length === 0 ? <Empty title="No viewing requests" /> : null}
      {data?.map((r) => <ReservationCard key={r.id} r={r} onDone={reload} />)}
    </Screen>
  );
}

function ReservationCard({ r, onDone }: { r: Reservation; onDone: () => void }) {
  const [suggest, setSuggest] = useState(false);
  const [date, setDate] = useState('');
  const [win, setWin] = useState<ReservationWindow | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  async function act(fields: Parameters<typeof updateReservation>[1]) {
    setBusy(true);
    try {
      await updateReservation(r.id, { ...fields, staff_note: note.trim() || null });
      onDone();
    } catch (e) {
      notify('Could not update', (e as Error).message);
      setBusy(false);
    }
  }

  async function sendSuggestion() {
    const d = parseDateInput(date);
    if (!d || !win) return notify('Pick a date (MM/DD/YYYY) and a time window');
    act({ status: 'new_time_suggested', suggested_date: d, suggested_window: win });
  }

  return (
    <Card>
      <Row style={{ justifyContent: 'space-between' }}>
        <Text style={{ fontFamily: fonts.serif, fontSize: 18, color: colors.text, flexShrink: 1 }}>{r.product_name}</Text>
        <StatusPill {...statusText[r.status]} />
      </Row>
      <Body muted style={{ fontSize: 14 }}>{r.member?.name || r.member?.email} · Product #{r.wc_product_id}</Body>
      <Body style={{ marginTop: space(2) }}>
        {day(r.preferred_date, { weekday: 'long', month: 'long', day: 'numeric' })}, {windowLabels[r.preferred_window]}
      </Body>
      {r.member_note ? <Body style={{ fontSize: 15 }}>“{r.member_note}”</Body> : null}
      {r.status === 'requested' ? (
        <View style={{ marginTop: space(3) }}>
          <Field label="Note to member (optional)" value={note} onChangeText={setNote} />
          {suggest ? (
            <>
              <Field label="Suggested date" value={date} onChangeText={setDate} placeholder="MM/DD/YYYY" />
              <Chips value={win} onChange={setWin} options={(Object.keys(windowLabels) as ReservationWindow[]).map((k) => ({ value: k, label: windowLabels[k] }))} />
              <Button small title="Send suggestion" onPress={sendSuggestion} busy={busy} />
            </>
          ) : (
            <Row>
              <Button small title="Confirm" onPress={() => act({ status: 'confirmed' })} busy={busy} />
              <Button small kind="secondary" title="Suggest another time" onPress={() => setSuggest(true)} />
              <Button small kind="danger" title="Decline" onPress={() => act({ status: 'declined' })} />
            </Row>
          )}
        </View>
      ) : r.status === 'confirmed' ? (
        <Button small kind="quiet" title="Mark as done" onPress={() => act({ status: 'closed' })} style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} />
      ) : null}
    </Card>
  );
}
