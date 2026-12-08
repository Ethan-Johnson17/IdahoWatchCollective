import { useState } from 'react';
import { ProductGrid } from '@/components/ProductCard';
import { Body, Chips, Empty, ErrorNote, Loading, Screen } from '@/components/ui';
import { listProducts, type ProductList } from '@/lib/api';
import { space } from '@/lib/theme';
import { useData } from '@/lib/useData';

export default function Shop() {
  const [list, setList] = useState<ProductList>('watches');
  const { data, error, loading, reload } = useData(() => listProducts(list), [list]);
  return (
    <Screen>
      <Chips
        value={list}
        onChange={setList}
        options={[{ value: 'watches', label: 'Watches' }, { value: 'swag', label: 'Collective swag' }]}
      />
      <Body muted style={{ marginBottom: space(4) }}>Checkout happens securely on the Simmons website. Some brands are sold in store only: contact Simmons for those.</Body>
      {error ? <ErrorNote message={error} onRetry={reload} /> : null}
      {loading && !data ? <Loading /> : null}
      {data && data.length === 0 ? <Empty title="Nothing here yet" /> : null}
      {data && data.length > 0 ? <ProductGrid products={data} reservable={list !== 'swag'} /> : null}
    </Screen>
  );
}
