// Reads products, events and articles from the Simmons WordPress site.
// The WooCommerce read-only keys stay here on the server, never in the app.
//
//   GET ?kind=products&list=new-arrivals|watches|swag
//   GET ?kind=product&id=123
//   GET ?kind=events
//   GET ?kind=articles
//   GET ?kind=article&slug=types-of-watch-movements
//   GET ?kind=videos
//
// Secrets: WP_URL, WC_CONSUMER_KEY, WC_CONSUMER_SECRET
// Optional: WC_CAT_NEW_ARRIVALS (default "new-arrivals"), WC_CAT_WATCHES ("watches"),
//           WC_CAT_SWAG ("collective-swag"), WC_TAG_IN_STORE ("in-store-only"),
//           WP_CAT_EDUCATION ("watches", the Journal category Learn reads), EVENTS_SOURCE ("tribe" | "posts"),
//           WP_CAT_EVENTS ("events", used when EVENTS_SOURCE=posts),
//           YT_PLAYLISTS (comma-separated YouTube playlist IDs for Learn's videos;
//           defaults to the Simmons channel's "How To" and "Mens Watches" playlists)
import { type Block, decodeEntities, htmlToBlocks, readMinutes } from '../_shared/blocks.ts';
import { caller, cors, json } from '../_shared/http.ts';
import { feedUrl, parseFeed, type Video } from '../_shared/youtube.ts';

const env = (k: string, d = '') => Deno.env.get(k) ?? d;
const WP = env('WP_URL').replace(/\/$/, '');
const LISTS: Record<string, string> = {
  'new-arrivals': env('WC_CAT_NEW_ARRIVALS', 'new-arrivals'),
  watches: env('WC_CAT_WATCHES', 'watches'),
  swag: env('WC_CAT_SWAG', 'collective-swag'),
};
const IN_STORE_TAG = env('WC_TAG_IN_STORE', 'in-store-only');

// --- small in-memory cache (per function instance) --------------------------
const cache = new Map<string, { at: number; value: unknown }>();
async function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.value as T;
  const value = await load();
  cache.set(key, { at: Date.now(), value });
  return value;
}

async function wc(path: string, params: Record<string, string | number> = {}) {
  const url = new URL(`${WP}/wp-json/wc/v3/${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  const auth = btoa(`${env('WC_CONSUMER_KEY')}:${env('WC_CONSUMER_SECRET')}`);
  const res = await fetch(url, { headers: { Authorization: `Basic ${auth}` } });
  if (!res.ok) throw new Error(`WooCommerce ${path}: ${res.status}`);
  return res.json();
}

async function wp(path: string, params: Record<string, string | number> = {}) {
  const url = new URL(`${WP}/wp-json/${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  const res = await fetch(url);
  if (!res.ok) throw new Error(`WordPress ${path}: ${res.status}`);
  // The host's bot check answers 200 with an HTML "One moment, please..." page.
  if (!(res.headers.get('content-type') ?? '').includes('json')) throw new Error(`WordPress ${path}: not JSON (bot check?)`);
  return res.json();
}

const stripHtml = (s = '') =>
  decodeEntities(s.replace(/<[^>]+>/g, '').replace(/\[\/?vc_[^\]]*\]/g, '')).replace(/\s+/g, ' ').trim();

// --- products ----------------------------------------------------------------
// deno-lint-ignore no-explicit-any
function toProduct(p: any) {
  const tags: string[] = (p.tags ?? []).map((t: { slug: string }) => t.slug);
  return {
    id: p.id as number,
    name: stripHtml(p.name),
    price: p.price ? Number(p.price) : null,
    regularPrice: p.regular_price ? Number(p.regular_price) : null,
    onSale: Boolean(p.on_sale),
    inStock: p.stock_status !== 'outofstock',
    inStoreOnly: tags.includes(IN_STORE_TAG),
    image: p.images?.[0]?.src ?? null,
    images: (p.images ?? []).map((i: { src: string }) => i.src) as string[],
    permalink: p.permalink as string,
    shortDescription: stripHtml(p.short_description),
    description: p.description as string,
    categories: (p.categories ?? []).map((c: { name: string }) => stripHtml(c.name)) as string[],
    dateCreated: p.date_created as string,
  };
}

// deno-lint-ignore no-explicit-any
function sellable(p: any) {
  return p.purchasable === true && p.stock_status === 'instock' && (p.manage_stock !== true || (p.stock_quantity ?? 0) > 0);
}

async function categoryId(taxonomy: 'products/categories' | 'posts', slug: string): Promise<number | null> {
  return cached(`cat:${taxonomy}:${slug}`, 60 * 60_000, async () => {
    const rows = taxonomy === 'products/categories'
      ? await wc('products/categories', { slug })
      : await wp('wp/v2/categories', { slug });
    return rows[0]?.id ?? null;
  });
}

async function products(list: string) {
  const slug = LISTS[list];
  if (!slug) throw new Error('Unknown list');
  return cached(`products:${list}`, 5 * 60_000, async () => {
    let id = await categoryId('products/categories', slug);
    // No "new arrivals" category on the store: show the newest watches instead.
    if (!id && list === 'new-arrivals') id = await categoryId('products/categories', LISTS.watches);
    if (!id) return [];
    // Only pieces the website sells right now: in stock and showing "Add to cart".
    // Out-of-stock watches show "Call for Availability" on the site and are left out.
    const rows = await wc('products', {
      category: id, status: 'publish', stock_status: 'instock',
      per_page: list === 'new-arrivals' ? 24 : 50, orderby: 'date', order: 'desc',
    });
    return rows.filter(sellable).map(toProduct);
  });
}

// --- events ------------------------------------------------------------------
async function events() {
  return cached('events', 5 * 60_000, async () => {
    if (env('EVENTS_SOURCE', 'tribe') === 'tribe') {
      // The Events Calendar plugin
      const data = await wp('tribe/events/v1/events', { per_page: 50, start_date: new Date().toISOString().slice(0, 10) });
      // deno-lint-ignore no-explicit-any
      return (data.events ?? []).map((e: any) => ({
        id: e.id as number,
        title: stripHtml(e.title),
        start: e.utc_start_date ? e.utc_start_date.replace(' ', 'T') + 'Z' : e.start_date,
        end: e.utc_end_date ? e.utc_end_date.replace(' ', 'T') + 'Z' : e.end_date,
        allDay: Boolean(e.all_day),
        place: e.venue?.venue ? stripHtml([e.venue.venue, e.venue.city].filter(Boolean).join(', ')) : '',
        summary: stripHtml(e.excerpt || e.description).slice(0, 280),
        image: e.image?.url ?? null,
        url: e.url as string,
      }));
    }
    // Fallback: ordinary posts in an "Events" category. The post date is used as the event date.
    const cat = await categoryId('posts', env('WP_CAT_EVENTS', 'events'));
    if (!cat) return [];
    const rows = await wp('wp/v2/posts', { categories: cat, per_page: 50, _embed: 1 });
    // deno-lint-ignore no-explicit-any
    return rows.map((p: any) => ({
      id: p.id, title: stripHtml(p.title.rendered), start: p.date_gmt + 'Z', end: null, allDay: false, place: '',
      summary: stripHtml(p.excerpt.rendered).slice(0, 280),
      image: p._embedded?.['wp:featuredmedia']?.[0]?.source_url ?? null, url: p.link,
    }));
  });
}

// --- articles ----------------------------------------------------------------
// Learn reads the Simmons Journal's "Watches" category. A post's topic is its child
// category under Watches if it has one (e.g. Movements, Complications, Care, Buying
// pre-owned), otherwise it's guessed from the title, otherwise "From the Journal".
const TOPIC_GUESSES: [RegExp, string][] = [
  [/movement|caliber|calibre|automatic|quartz|spring drive|chronometer/i, 'Movements'],
  [/complication|chronograph|\bgmt\b|moon ?phase|perpetual|tourbillon/i, 'Complications'],
  [/pre-?owned|vintage|box and papers|full set/i, 'Buying pre-owned'],
  [/band|strap|bracelet|clean|servic|water.?resist|wind|care\b/i, 'Care'],
];
const guessTopic = (title: string) => TOPIC_GUESSES.find(([re]) => re.test(title))?.[1] ?? 'From the Journal';

async function journalCategory() {
  const edu = await categoryId('posts', env('WP_CAT_EDUCATION', 'watches'));
  if (!edu) return null;
  return cached('journal:children', 60 * 60_000, async () => {
    const children: { id: number; name: string }[] = await wp('wp/v2/categories', { parent: edu, per_page: 100 });
    return { edu, topics: new Map(children.map((c) => [c.id, stripHtml(c.name)])) };
  });
}

/** The opening paragraph, cut at a word near 180 characters. */
function excerptOf(body: Block[]) {
  const first = body.find((b) => b.type === 'paragraph');
  if (first?.type !== 'paragraph') return '';
  const text = first.inlines.map((r) => r.text).join('');
  return text.length <= 180 ? text : text.slice(0, 180).replace(/\s+\S*$/, '') + '…';
}

// deno-lint-ignore no-explicit-any
function toArticle(p: any, topics: Map<number, string>, body: Block[]) {
  const title = stripHtml(p.title.rendered);
  return {
    slug: p.slug as string,
    title,
    excerpt: excerptOf(body) || stripHtml(p.excerpt.rendered).replace(/\s*\[?(?:…|\.\.\.)\]?\s*$/, '…'),
    topic: (p.categories as number[]).map((c) => topics.get(c)).find(Boolean) ?? guessTopic(title),
    image: p._embedded?.['wp:featuredmedia']?.[0]?.source_url ?? null,
    date: p.date as string,
    url: p.link as string,
    source: 'journal' as const,
    readMinutes: readMinutes(body),
  };
}

async function articles() {
  return cached('articles', 10 * 60_000, async () => {
    const cat = await journalCategory();
    if (!cat) return [];
    const rows = await wp('wp/v2/posts', {
      categories: [cat.edu, ...cat.topics.keys()].join(','), per_page: 100, _embed: 'wp:featuredmedia',
      _fields: 'id,slug,date,title,excerpt,content,categories,link,_links,_embedded',
    });
    // deno-lint-ignore no-explicit-any
    return rows.map((p: any) => toArticle(p, cat.topics, htmlToBlocks(p.content.rendered)));
  });
}

/** One Journal post by slug, with its body as blocks, or null if there's none. */
async function article(slug: string) {
  if (!/^[a-z0-9-]{1,200}$/.test(slug)) return null;
  return cached(`article:${slug}`, 10 * 60_000, async () => {
    const rows = await wp('wp/v2/posts', { slug, _embed: 'wp:featuredmedia' });
    if (!rows.length) return null;
    const cat = await journalCategory();
    const body = htmlToBlocks(rows[0].content.rendered);
    return { ...toArticle(rows[0], cat?.topics ?? new Map(), body), body };
  });
}

// --- videos ------------------------------------------------------------------
// The newest videos across the chosen playlists, from YouTube's public feeds.
const PLAYLISTS = env('YT_PLAYLISTS', 'PL894mrXiHPaTXtdpp4LM7j2e9Y2a7Sb9C,PL894mrXiHPaQpHremMldkk-RYbNkyHp2t')
  .split(',').map((id) => id.trim()).filter((id) => /^[\w-]{10,64}$/.test(id));

async function videos() {
  return cached('videos', 30 * 60_000, async () => {
    const feeds = await Promise.allSettled(PLAYLISTS.map(async (id) => {
      const res = await fetch(feedUrl(id));
      if (!res.ok) throw new Error(`YouTube playlist ${id}: ${res.status}`);
      return parseFeed(await res.text());
    }));
    const byId = new Map<string, Video>();
    for (const f of feeds) {
      if (f.status === 'rejected') console.error(f.reason);
      else for (const v of f.value) if (!byId.has(v.id)) byId.set(v.id, v);
    }
    if (!byId.size && feeds.some((f) => f.status === 'rejected')) throw new Error('YouTube feeds unavailable');
    return [...byId.values()].sort((a, b) => b.published.localeCompare(a.published));
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (!WP) return json({ error: 'WP_URL is not configured' }, 500);
  if (!(await caller(req))) return json({ error: 'Not signed in' }, 401);

  const q = new URL(req.url).searchParams;
  try {
    switch (q.get('kind')) {
      case 'products': return json(await products(q.get('list') ?? 'new-arrivals'));
      case 'product': return json(toProduct(await wc(`products/${Number(q.get('id'))}`)));
      case 'events': return json(await events());
      case 'articles': return json(await articles());
      case 'article': return json(await article(q.get('slug') ?? ''));
      case 'videos': return json(await videos());
      default: return json({ error: 'Unknown kind' }, 400);
    }
  } catch (e) {
    console.error(e);
    return json({ error: 'Could not reach the website right now' }, 502);
  }
});
