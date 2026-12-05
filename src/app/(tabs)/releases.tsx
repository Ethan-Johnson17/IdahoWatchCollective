import { View, useWindowDimensions } from 'react-native';
import { gridWidth, ProductCard } from '@/components/ProductCard';
import { Body, Empty, ErrorNote, Loading, Screen } from '@/components/ui';
import { listProducts } from '@/lib/api';
import { space } from '@/lib/theme';
import { useData } from '@/lib/useData';

export default function Releases() {
  const { width } = useWindowDimensions();
  const { data, error, loading, reload } = useData(() => listProducts('new-arrivals'));
  const g = gridWidth(width);
  return (
    <Screen>
      <Body muted style={{ marginBottom: space(4) }}>New arrivals at Simmons, newest first.</Body>
      {error ? <ErrorNote message={error} onRetry={reload} /> : null}
      {loading && !data ? <Loading /> : null}
      {data && data.length === 0 ? <Empty title="Nothing new this week" body="New arrivals show up here as soon as they're on the website." /> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space(3) }}>
        {data?.map((p) => <ProductCard key={p.id} product={p} width={g.width} />)}
      </View>
    </Screen>
  );
}
