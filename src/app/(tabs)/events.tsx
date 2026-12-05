import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Body, Button, Card, Empty, ErrorNote, Loading, Row, Screen, StatusPill, notify } from '@/components/ui';
import { listEvents, listMyRsvps, setRsvp } from '@/lib/api';
import { useMember } from '@/lib/auth';
import { day, time } from '@/lib/format';
import { colors, fonts, space } from '@/lib/theme';
import type { WpEvent } from '@/lib/types';
import { useData } from '@/lib/useData';

export default function Events() {
  const member = useMember();
  const events = useData(listEvents);
  const rsvps = useData(() => listMyRsvps(member.id), [member.id]);
  const [busy, setBusy] = useState<number | null>(null);
  const going = new Set((rsvps.data ?? []).filter((r) => r.status === 'going').map((r) => r.wp_event_id));

  async function toggle(e: WpEvent) {
    setBusy(e.id);
    try {
      await setRsvp(member.id, e, !going.has(e.id));
      await rsvps.reload();
    } catch (err) {
      notify('Could not save your RSVP', String((err as Error).message));
    } finally {
      setBusy(null);
    }
  }

  const upcoming = (events.data ?? []).filter((e) => new Date(e.end ?? e.start) >= new Date());
  return (
    <Screen>
      {events.error ? <ErrorNote message={events.error} onRetry={events.reload} /> : null}
      {events.loading && !events.data ? <Loading /> : null}
      {events.data && upcoming.length === 0 ? <Empty title="No events scheduled" body="New Collective events will appear here." /> : null}
      {upcoming.map((e) => {
        const d = new Date(e.start);
        const isGoing = going.has(e.id);
        return (
          <Card key={e.id} style={styles.card}>
            <View style={styles.date}>
              <Text style={styles.month}>{d.toLocaleDateString('en-US', { month: 'short' }).toUpperCase()}</Text>
              <Text style={styles.dayNum}>{d.getDate()}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{e.title}</Text>
              <Body muted style={{ fontSize: 14 }}>
                {day(e.start, { weekday: 'long', month: 'long', day: 'numeric' })}{e.allDay ? '' : ` · ${time(e.start)}`}
                {e.place ? ` · ${e.place}` : ''}
              </Body>
              {e.summary ? <Body style={{ marginTop: space(2), fontSize: 15 }}>{e.summary}</Body> : null}
              <Row style={{ marginTop: space(3) }}>
                <Button small kind={isGoing ? 'secondary' : 'primary'} title={isGoing ? 'Cancel RSVP' : 'RSVP'} busy={busy === e.id} onPress={() => toggle(e)} />
                <Button small kind="quiet" title="Details" onPress={() => WebBrowser.openBrowserAsync(e.url)} />
                {isGoing ? <StatusPill text="You're going" tone="good" /> : null}
              </Row>
            </View>
          </Card>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', gap: space(4) },
  date: { width: 56, height: 64, borderRadius: 10, backgroundColor: colors.navy, alignItems: 'center', justifyContent: 'center' },
  month: { color: colors.brass, fontFamily: fonts.sans, fontSize: 12, letterSpacing: 1.5 },
  dayNum: { color: colors.cream, fontFamily: fonts.serif, fontSize: 24 },
  title: { fontFamily: fonts.serif, fontSize: 19, color: colors.ink, marginBottom: 2 },
});
