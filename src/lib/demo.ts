// Sample data for demo mode (no Supabase keys). Changes live in memory only.
import type {
  Article, Member, Product, Reservation, Rsvp, ServiceEvent, Watch, WatchDocument, WatchPhoto, WatchRequest, WishlistItem, WpEvent,
} from './types';

const me: Member = {
  id: 'demo-member', name: 'Demo Member', email: 'demo@example.com', phone: null, role: 'owner',
  membership: 'free', joined_at: '2027-01-01T00:00:00Z', deactivated_at: null, created_at: '2026-12-20T00:00:00Z',
};

const w = (id: string, slot: number, brand: string, model: string, reference: string, extra: Partial<Watch> = {}): Watch => ({
  id, member_id: me.id, brand, model, reference, has_serial: true, purchase_date: null, price_paid: null,
  purchased_at_simmons: false, winder_slot: slot, notes: '', created_at: '2026-12-01T00:00:00Z', photo: null, ...extra,
});

export const demo = {
  me,
  serials: { w1: 'DEMO-81234567', w2: 'DEMO-3X91K2', w3: 'DEMO-77Q013' } as Record<string, string>,
  watches: [
    w('w1', 0, 'Omega', 'Speedmaster Professional', '310.30.42.50.01.001', { purchase_date: '2023-06-14', purchased_at_simmons: true, price_paid: 7000 }),
    w('w2', 1, 'Tudor', 'Black Bay 58', 'M79030N-0001', { purchase_date: '2021-11-02', purchased_at_simmons: true }),
    w('w3', 2, 'Grand Seiko', 'Snowflake', 'SBGA211', { purchase_date: '2019-03-20' }),
    w('w4', 3, 'Hamilton', 'Khaki Field Mechanical', 'H69439931', { has_serial: false }),
  ] as Watch[],
  photos: [] as WatchPhoto[],
  documents: [
    { id: 'd1', watch_id: 'w1', type: 'box_and_papers', title: 'Box and warranty card', storage_path: null, warranty_expires_on: '2028-06-14', created_at: '2023-06-14' },
    { id: 'd2', watch_id: 'w1', type: 'receipt', title: 'Simmons receipt', storage_path: null, warranty_expires_on: null, created_at: '2023-06-14' },
    { id: 'd3', watch_id: 'w2', type: 'warranty_card', title: 'Tudor warranty', storage_path: null, warranty_expires_on: '2026-11-02', created_at: '2021-11-02' },
  ] as WatchDocument[],
  service: [
    { id: 's1', watch_id: 'w3', service_date: '2025-04-10', type: 'cleaning', done_by_simmons: true, notes: 'Case and bracelet cleaned, gaskets checked.' },
  ] as ServiceEvent[],
  wishlist: [
    { id: 'l1', member_id: me.id, brand: 'Rolex', model: 'Explorer', reference: '224270', notes: '' },
  ] as WishlistItem[],
  requests: [
    {
      id: 'r1', member_id: me.id, watch_id: 'w1', type: 'valuation', condition: 'Excellent', has_box: true, has_papers: true,
      member_note: '', status: 'answered', staff_reply: 'Lovely example with full set.', estimate_low: 6200, estimate_high: 6800,
      answered_at: '2026-11-20T17:00:00Z', created_at: '2026-11-17T17:00:00Z',
    },
  ] as WatchRequest[],
  reservations: [] as Reservation[],
  rsvps: [] as Rsvp[],
  members: [me] as Member[],
};

const now = new Date();
const inDays = (n: number, h = 18) => {
  const d = new Date(now);
  d.setDate(d.getDate() + n);
  d.setHours(h, 0, 0, 0);
  return d.toISOString();
};

// A snapshot of real listings from simmonsfinejewelry.com (names, prices, links as of Dec 2026).
// Photos aren't bundled yet, so cards show the Simmons placeholder; the live app loads each
// product's own photos from WooCommerce.
export const demoProducts: Record<string, Product[]> = {
  'new-arrivals': [
    real(383813, 'Breitling Endurance Pro 44, X82310A51B1S2', 3700, 'breitling-endurance-pro-44-x82310a51b1s2', 'Endurance Pro', 0),
    real(383782, 'Breitling Chronomat B01 Chronograph 42, Ice Blue Dial, PB0158101C1A1', 13900, 'breitling-chronomat-b01-chronograph-42-ice-blue-dial-pb0158101c1a1', 'Chronomat', 1),
    real(383545, 'Oris Artelier Complication, White Dial, Moonphase, 39.5mm', 2950, 'oris-artelier-complication-white-dial-moonphase-39-5mm', 'Artelier', 2),
    real(383542, 'Norqain Wild ONE Skeleton Titanium 42mm, Mint Green', 7250, 'norqain-wild-one-skeleton-titanium-42mm-mint-green', 'Wild One', 3),
    real(383541, 'TAG Heuer Carrera Day-Date, Green Dial, 41mm', 4450, 'tag-heuer-carrera-day-date-green-dial-41mm', 'Carrera', 4),
    real(383522, 'Seiko Prospex 1968 Heritage Diver\u2019s GMT Automatic, Green Dial HBC001', 1700, 'seiko-prospex-1968-heritage-divers-gmt-automatic-green-dial-hbc001', 'Prospex', 5),
  ],
  watches: [
    real(382700, 'Grand Seiko Sport Spring Drive GMT \u201cTokyo Lion\u201d SBGE307', 11500, 'grand-seiko-sport-spring-drive-gmt-tokyo-lion-sbge307', 'GS Sport', 0),
    real(380391, 'Rolex GMT-Master II, Ref. 116713LN (Pre-Owned, Box/Papers)', 18500, 'rolex-gmt-master-ii-ref-116713ln-pre-owned-box-papers', 'Pre-Owned', 1),
    real(383528, 'TAG Heuer Carrera Chronograph, Silver Panda Dial, 42mm', 6850, 'tag-heuer-carrera-chronograph-silver-panda-dial-42mm', 'Carrera', 2),
    real(383805, 'Breitling Navitimer B09 Chronograph 41, AB0950211C1X1', 7900, 'breitling-navitimer-b09-chronograph-41-ab0950211c1x1', 'Navitimer', 3),
    real(380392, 'Rolex Datejust 31, 178273, on Jubilee (Pre-Owned, Box/Papers)', 18750, 'rolex-datejust-31-178273-on-jubilee-pre-owned-box-papers', 'Pre-Owned', 4),
    real(382490, 'Seiko Prospex Automatic Diver, Black Dial SRPL13', 595, 'seiko-prospex-automatic-diver-black-dial-srpl13', 'Prospex', 5),
    real(378483, 'Rolex Pre-Owned Submariner Date Black Dial', 17900, 'rolex-pre-owned-submariner-date-black-dial', 'Pre-Owned', 6),
  ],
  swag: [
    p(201, 'Collective Watch Roll — Navy', 85, false, ['Collective Swag']),
    p(202, 'Collective Cap', 32, false, ['Collective Swag']),
    p(203, 'Microfiber Polishing Cloth (3-pack)', 12, false, ['Collective Swag']),
  ],
};

function real(id: number, name: string, price: number, slug: string, category: string, order: number): Product {
  const created = new Date(now);
  created.setDate(created.getDate() - order);
  return {
    id, name, price, regularPrice: price, onSale: false, inStock: true, inStoreOnly: false, image: null, images: [],
    permalink: `https://www.simmonsfinejewelry.com/product/${slug}/`, shortDescription: '', categories: [category],
    dateCreated: created.toISOString(),
  };
}

function p(id: number, name: string, price: number, inStoreOnly: boolean, categories: string[]): Product {
  return {
    id, name, price, regularPrice: price, onSale: false, inStock: true, inStoreOnly, image: null, images: [],
    permalink: 'https://simmonsfinejewelry.com/', shortDescription: '', categories, dateCreated: now.toISOString(),
  };
}

export const demoEvents: WpEvent[] = [
  { id: 301, title: 'Collective Night: Winter Divers', start: inDays(12), end: inDays(12, 20), allDay: false, place: 'Simmons Fine Jewelry', summary: 'An evening with dive watches old and new. Bring yours.', image: null, url: 'https://simmonsfinejewelry.com/' },
  { id: 302, title: 'Watch Hours: Bracelet sizing and care', start: inDays(26, 11), end: inDays(26, 14), allDay: false, place: 'Simmons Fine Jewelry', summary: 'Drop in for sizing, cleaning and questions.', image: null, url: 'https://simmonsfinejewelry.com/' },
];

export const demoArticles: Article[] = [
  a(401, 'Automatic, manual or quartz?', 'Movements', 'How each movement works and what living with it is like.'),
  a(402, 'What a GMT complication is for', 'Complications', 'Tracking a second time zone, and how to read the fourth hand.'),
  a(403, 'How often should a watch be serviced?', 'Care', 'Service intervals, water resistance checks and signs it is time.'),
  a(404, 'Buying pre-owned: what "full set" means', 'Buying pre-owned', 'Box, papers, receipts, and why they matter for value.'),
];
function a(id: number, title: string, topic: string, excerpt: string): Article {
  return { id, title, topic, excerpt, image: null, date: now.toISOString(), url: 'https://simmonsfinejewelry.com/' };
}
