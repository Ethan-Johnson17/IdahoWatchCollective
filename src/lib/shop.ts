import type { Product } from './types';

/** Simmons' main line, as shown on the website's "Call for Availability" button. */
export const STORE_PHONE = { display: '208.888.2799', tel: 'tel:+12088882799' };

// Brands Simmons never sells new online (pre-owned pieces of them can be). Matched on whole words in the product name, so
// "Grand Seiko" is contact-only while plain "Seiko" stays buyable. Every other brand
// the website sells (Rolex, Seiko, Norqain, Bell & Ross, Oris, U-Boat, ...) gets
// "Buy on website". The name is used rather than the site's Brand attribute because
// pre-owned pieces carry the supplier there (e.g. "Simmons Exclusive"), not the maker.
const CONTACT_ONLY_BRANDS = /\b(grand seiko|tag heuer|breitling)\b/i;
// The website writes "Pre-Owned", "Pre Owned" and "Preowned".
const PRE_OWNED = /\bpre[- ]?owned\b/i;

/** True for watches that can't be bought online: members contact the store instead. */
export function isContactOnly(product: Product) {
  return CONTACT_ONLY_BRANDS.test(product.name) && !PRE_OWNED.test(product.name);
}
