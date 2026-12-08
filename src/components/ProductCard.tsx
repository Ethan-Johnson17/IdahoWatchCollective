import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Image, Linking, StyleSheet, Text, View } from 'react-native';
import { money } from '@/lib/format';
import { isContactOnly, STORE_PHONE } from '@/lib/shop';
import { colors, fonts, space } from '@/lib/theme';
import type { Product } from '@/lib/types';
import { Button, Card } from './ui';

/**
 * A product from the website. Buying happens on the website; in-store pieces get "Reserve to view";
 * brands Simmons never sells online (see lib/shop) get "Contact Simmons Fine Jewelry".
 */
export function ProductCard({ product, width, reservable }: { product: Product; width: number; reservable: boolean }) {
  const reserve = () => router.push({ pathname: '/reserve', params: { id: String(product.id), name: product.name } });
  const buy = () => WebBrowser.openBrowserAsync(product.permalink);
  const contact = () => Linking.openURL(STORE_PHONE.tel).catch(() => {});
  const contactOnly = isContactOnly(product);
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
            {contactOnly ? (
              <View>
                <Button small title="Contact Simmons Fine Jewelry" onPress={contact} />
                <Text style={styles.phone}>Call {STORE_PHONE.display}</Text>
              </View>
            ) : (
              <Button small title={product.inStock ? 'Buy on website' : 'View on website'} onPress={buy} />
            )}
            {reservable ? (
              <Button small kind="secondary" title="Reserve to view" onPress={reserve} />
            ) : null}
          </View>
        )}
      </View>
    </Card>
  );
}

const GAP = space(3);
const MIN_CARD = 150;

/**
 * A centred grid of product cards. It measures its own width (not the window's), so it
 * stays centred inside narrow frames, split views and anywhere the screen is padded.
 */
/** `reservable`: watches can be reserved to view in store; swag can't. */
export function ProductGrid({ products, reservable }: { products: Product[]; reservable: boolean }) {
  const [width, setWidth] = useState(0);
  const cols = Math.max(1, Math.min(3, Math.floor((width + GAP) / (MIN_CARD + GAP))));
  const card = Math.floor((width - GAP * (cols - 1)) / cols);
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ width: '100%' }}>
      {width > 0 ? (
        <View style={[styles.grid, { width: card * cols + GAP * (cols - 1) }]}>
          {products.map((p) => <ProductCard key={p.id} product={p} width={card} reservable={reservable} />)}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP, alignSelf: 'center' },
  image: { backgroundColor: colors.navy, alignItems: 'center', justifyContent: 'center' },
  noImage: { fontFamily: fonts.serif, color: colors.steel, fontSize: 18, letterSpacing: 2 },
  badge: {
    position: 'absolute', top: 8, left: 8, backgroundColor: colors.primary, color: colors.onPrimary, fontFamily: fonts.sans,
    fontSize: 11, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99,
  },
  name: { fontFamily: fonts.serif, fontSize: 16, lineHeight: 20, color: colors.text, height: 40, overflow: 'hidden' },
  price: { fontFamily: fonts.sans, fontSize: 15, color: colors.text, marginTop: 4, fontWeight: '600' },
  phone: { fontFamily: fonts.sans, fontSize: 12, color: colors.muted, textAlign: 'center', marginTop: 6 },
  was: { textDecorationLine: 'line-through', color: colors.muted, fontWeight: '400' },
});
