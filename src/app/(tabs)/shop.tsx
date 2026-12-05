import { useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { gridWidth, ProductCard } from '@/components/ProductCard';
import { Body, Chips, Empty, ErrorNote, Loading, Screen } from '@/components/ui';
import { listProducts, type ProductList } from '@/lib/api';
import { space } from '@/lib/theme';
import { useData } from '@/lib/useData';

export default function Shop() {
  const { width } = useWindowDimensions();
  const [list, setList] = useState<ProductList>('watches');
  const { data, error, loading, reload } = useData(() => listProducts(list), [list]);
  const g = gridWidth(width);
  return (
    <Screen>
      <Chips
        value={list}
        onChange={setList}
        options={[{ value: 'watches', label: 'Watches' }, { value: 'swag', label: 'Collective swag' }]}
      />
      <Body muted style={{ marginBottom: space(4) }}>Checkout happens securely on the Simmons website.</Body>
      {error ? <ErrorNote message={error} onRetry={reload} /> : null}
      {loading && !data ? <Loading /> : null}
      {data && data.length === 0 ? <Empty title="Nothing here yet" /> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space(3) }}>
        {data?.map((p) => <ProductCard key={p.id} product={p} width={g.width} />)}
      </View>
    </Screen>
  );
}
