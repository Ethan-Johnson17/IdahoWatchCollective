import { ProductGrid } from '@/components/ProductCard';
import { Body, Empty, ErrorNote, Loading, Screen } from '@/components/ui';
import { listProducts } from '@/lib/api';
import { space } from '@/lib/theme';
import { useData } from '@/lib/useData';

export default function Releases() {
  const { data, error, loading, reload } = useData(() => listProducts('new-arrivals'));
  return (
    <Screen>
      <Body muted style={{ marginBottom: space(4) }}>New arrivals at Simmons, newest first.</Body>
      {error ? <ErrorNote message={error} onRetry={reload} /> : null}
      {loading && !data ? <Loading /> : null}
      {data && data.length === 0 ? <Empty title="Nothing new this week" body="New arrivals show up here as soon as they're on the website." /> : null}
      {data && data.length > 0 ? <ProductGrid products={data} reservable /> : null}
    </Screen>
  );
}
