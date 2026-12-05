import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Image, StyleSheet, Text, View } from 'react-native';
import { money } from '@/lib/format';
import { colors, fonts, space } from '@/lib/theme';
import type { Product } from '@/lib/types';
import { Button, Card } from './ui';

/** A product from the website. Buying happens on the website; in-store pieces get "Reserve to view". */
export function ProductCard({ product, width }: { product: Product; width: number }) {
  const reserve = () => router.push({ pathname: '/reserve', params: { id: String(product.id), name: product.name } });
  const buy = () => WebBrowser.openBrowserAsync(product.permalink);
  return (
    <Card style={{ width, padding: 0, overflow: 'hidden' }}>
      <View style={[styles.image, { height: width * 0.8 }]}>
        {product.image ? (
          <Image source={{ uri: product.image }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityIgnoresInvertColors />
        ) : (
          <Text style={styles.noImage}>Simmons</Text>
        )}
        {product.inStoreOnly ? <Text style={styles.badge}>In store</Text> : null}
      </View>
      <View style={{ padding: space(3.5) }}>
        <Text style={styles.name} numberOfLines={2}>{product.name}</Text>
        <Text style={styles.price}>
          {product.onSale && product.regularPrice ? <Text style={styles.was}>{money(product.regularPrice)}  </Text> : null}
          {product.price ? money(product.price) : 'Price on request'}
        </Text>
        {product.inStoreOnly ? (
          <Button small title="Reserve to view" onPress={reserve} style={{ marginTop: space(3) }} />
        ) : (
          <View style={{ gap: space(2), marginTop: space(3) }}>
            <Button small title={product.inStock ? 'Buy on website' : 'View on website'} onPress={buy} />
            {product.categories.some((c) => /watch|arrival/i.test(c)) ? (
              <Button small kind="secondary" title="Reserve to view" onPress={reserve} />
            ) : null}
          </View>
        )}
      </View>
    </Card>
  );
}

/** Column width for a product grid inside a max-760 screen. */
export function gridWidth(windowWidth: number) {
  const inner = Math.min(windowWidth, 760) - space(5) * 2;
  const cols = inner > 520 ? 3 : 2;
  return { cols, width: Math.floor((inner - space(3) * (cols - 1)) / cols) };
}

const styles = StyleSheet.create({
  image: { backgroundColor: colors.navy, alignItems: 'center', justifyContent: 'center' },
  noImage: { fontFamily: fonts.serif, color: colors.steel, fontSize: 18, letterSpacing: 2 },
  badge: {
    position: 'absolute', top: 8, left: 8, backgroundColor: colors.primary, color: colors.onPrimary, fontFamily: fonts.sans,
    fontSize: 11, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99,
  },
  name: { fontFamily: fonts.serif, fontSize: 16, color: colors.text, minHeight: 40 },
  price: { fontFamily: fonts.sans, fontSize: 15, color: colors.text, marginTop: 4, fontWeight: '600' },
  was: { textDecorationLine: 'line-through', color: colors.muted, fontWeight: '400' },
});
