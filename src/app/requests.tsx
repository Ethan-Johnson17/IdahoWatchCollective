import { router } from 'expo-router';
import { Text } from 'react-native';
import { Body, Button, Card, Empty, ErrorNote, H2, Loading, Row, Screen, StatusPill } from '@/components/ui';
import { acceptSuggestedTime, cancelReservation, closeRequest, listMyRequests } from '@/lib/api';
import { useMember } from '@/lib/auth';
import { day, estimateText, statusText, watchName } from '@/lib/format';
import { colors, fonts, space } from '@/lib/theme';
import { windowLabels } from '@/lib/types';
import { useData } from '@/lib/useData';

export default function MyRequests() {
  const member = useMember();
  const { data, error, loading, reload } = useData(() => listMyRequests(member.id), [member.id]);
  if (loading && !data) return <Loading />;
  const reqs = data?.requests ?? [];
  const res = data?.reservations ?? [];

  return (
    <Screen>
      {error ? <ErrorNote message={error} onRetry={reload} /> : null}
      {data && reqs.length + res.length === 0 ? (
        <Empty title="No requests yet" body="Ask for a valuation or trade-in from any watch in your vault, or reserve a piece from Releases." />
      ) : null}

      {reqs.length > 0 ? <H2>Valuations and trade-ins</H2> : null}
      {reqs.map((r) => (
        <Card key={r.id} onPress={() => router.push(`/watch/${r.watch_id}`)}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={styles.title}>{r.type === 'valuation' ? 'Valuation' : 'Trade-in offer'}{r.watch ? ` · ${watchName(r.watch)}` : ''}</Text>
            <StatusPill {...statusText[r.status]} />
          </Row>
          <Body muted style={{ fontSize: 14 }}>Sent {day(r.created_at)}</Body>
          {r.estimate_low || r.estimate_high ? <Text style={[styles.title, { marginTop: space(2) }]}>{estimateText(r.estimate_low, r.estimate_high)}</Text> : null}
          {r.staff_reply ? <Body style={{ fontSize: 15, marginTop: space(1) }}>{r.staff_reply}</Body> : null}
          {r.status === 'answered' ? <Button small kind="quiet" title="Mark as done" onPress={() => closeRequest(r.id).then(reload)} style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} /> : null}
        </Card>
      ))}

      {res.length > 0 ? <H2 style={{ marginTop: space(4) }}>Viewing requests</H2> : null}
      {res.map((r) => (
        <Card key={r.id}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={styles.title}>{r.product_name}</Text>
            <StatusPill {...statusText[r.status]} />
          </Row>
          <Body muted style={{ fontSize: 14 }}>{day(r.preferred_date, { weekday: 'long', month: 'long', day: 'numeric' })}, {windowLabels[r.preferred_window]}</Body>
          {r.status === 'new_time_suggested' && r.suggested_date && r.suggested_window ? (
            <>
              <Body style={{ marginTop: space(2) }}>
                Simmons suggested {day(r.suggested_date, { weekday: 'long', month: 'long', day: 'numeric' })}, {windowLabels[r.suggested_window]}.
              </Body>
              <Button small title="Accept this time" onPress={() => acceptSuggestedTime(r).then(reload)} style={{ alignSelf: 'flex-start', marginTop: space(2) }} />
            </>
          ) : null}
          {r.staff_note ? <Body style={{ fontSize: 15, marginTop: space(1) }}>{r.staff_note}</Body> : null}
          {['requested', 'confirmed', 'new_time_suggested'].includes(r.status) ? (
            <Button small kind="quiet" title="Cancel" onPress={() => cancelReservation(r.id).then(reload)} style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} />
          ) : null}
        </Card>
      ))}
    </Screen>
  );
}

const styles = { title: { fontFamily: fonts.serif, fontSize: 17, color: colors.text, flexShrink: 1 } };
