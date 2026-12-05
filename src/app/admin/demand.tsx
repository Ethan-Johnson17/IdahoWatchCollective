import { Text } from 'react-native';
import { AdminNav } from '@/components/AdminNav';
import { Body, Card, Empty, ErrorNote, Loading, Row, Screen } from '@/components/ui';
import { wishlistDemand } from '@/lib/api';
import { colors, fonts, space } from '@/lib/theme';
import { useData } from '@/lib/useData';

/** What members are hunting for, most-wanted first. */
export default function Demand() {
  const { data, error, loading, reload } = useData(wishlistDemand);
  return (
    <Screen>
      <AdminNav />
      <Body muted style={{ marginBottom: space(4) }}>Combined wishlists. Names are grouped ignoring capitals and spaces.</Body>
      {error ? <ErrorNote message={error} onRetry={reload} /> : null}
      {loading && !data ? <Loading /> : null}
      {data && data.length === 0 ? <Empty title="No wishlist items yet" /> : null}
      {data?.map((d, i) => (
        <Card key={i}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={{ fontFamily: fonts.serif, fontSize: 17, color: colors.text, flexShrink: 1 }}>
              {[d.brand, d.model].filter(Boolean).join(' ')}{d.reference ? ` · ${d.reference}` : ''}
            </Text>
            <Text style={{ fontFamily: fonts.sans, fontWeight: '700', color: colors.text }}>{d.members} member{d.members === 1 ? '' : 's'}</Text>
          </Row>
        </Card>
      ))}
    </Screen>
  );
}
