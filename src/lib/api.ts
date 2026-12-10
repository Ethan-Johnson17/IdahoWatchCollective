// All reads and writes the screens use. In demo mode they act on sample data.
import { guides } from '@/content/guides';
import { demo, demoEvents, demoProducts } from './demo';
import { demoJournal } from './demoJournal';
import { demoVideos } from './demoVideos';
import { markdownToBlocks, readMinutes } from './markdown';
import { isDemo, supabase } from './supabase';
import type {
  Article, ArticleDetail, Crop, Video, DocumentType, Estimate, Member, Product, RequestType, Reservation, ReservationStatus, ReservationWindow,
  Rsvp, ServiceEvent, ServiceType, Watch, WatchDocument, WatchPhoto, WatchRequest, WishlistItem, WpEvent,
} from './types';

const BUCKET = 'vault';
const uid = () => Math.random().toString(36).slice(2);

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

async function signedUrls(paths: string[]): Promise<Record<string, string>> {
  if (!paths.length) return {};
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(paths, 60 * 60);
  if (error) throw new Error(error.message);
  return Object.fromEntries((data ?? []).flatMap((d) => (d.path && d.signedUrl ? [[d.path, d.signedUrl]] : [])));
}

// ---------------------------------------------------------------------------
// Account
// ---------------------------------------------------------------------------

export async function getMyMember(userId: string): Promise<Member | null> {
  if (isDemo) return demo.me;
  const m = check(await supabase.from('members').select('*').eq('id', userId).maybeSingle()) as Member | null;
  if (m && !m.joined_at) {
    await supabase.from('members').update({ joined_at: new Date().toISOString() }).eq('id', userId);
  }
  return m;
}

export async function updateMyProfile(id: string, fields: { name: string; phone: string | null }) {
  if (isDemo) return void Object.assign(demo.me, fields);
  check(await supabase.from('members').update(fields).eq('id', id));
}

export async function deleteMyAccount() {
  if (isDemo) throw new Error('Demo mode: nothing to delete.');
  const { error } = await supabase.functions.invoke('delete-account', { method: 'POST' });
  if (error) throw new Error(error.message);
  await supabase.auth.signOut();
}

// ---------------------------------------------------------------------------
// Vault
// ---------------------------------------------------------------------------

export async function listWatches(memberId: string): Promise<Watch[]> {
  if (isDemo) {
    return demo.watches.map((w) => ({ ...w, photo: demo.photos.find((p) => p.watch_id === w.id && p.is_primary) ?? null }));
  }
  const watches = check(
    await supabase.from('watches').select('*, watch_photos(*)').eq('member_id', memberId)
      .order('winder_slot', { ascending: true, nullsFirst: false }).order('created_at'),
  ) as (Watch & { watch_photos: WatchPhoto[] })[];
  const primary = watches.map((w) => w.watch_photos.find((p) => p.is_primary) ?? w.watch_photos[0]).filter(Boolean) as WatchPhoto[];
  const urls = await signedUrls(primary.map((p) => p.storage_path));
  return watches.map(({ watch_photos, ...w }) => {
    const p = watch_photos.find((x) => x.is_primary) ?? watch_photos[0];
    return { ...w, photo: p ? { ...p, url: urls[p.storage_path] } : null };
  });
}

export type WatchDetail = {
  watch: Watch;
  photos: WatchPhoto[];
  documents: WatchDocument[];
  service: ServiceEvent[];
  requests: WatchRequest[];
  estimate: Estimate | null;
};

export async function getWatch(id: string): Promise<WatchDetail> {
  if (isDemo) {
    const watch = demo.watches.find((w) => w.id === id);
    if (!watch) throw new Error('Watch not found');
    const requests = demo.requests.filter((r) => r.watch_id === id);
    const answered = requests.filter((r) => r.type === 'valuation' && r.answered_at && (r.estimate_low || r.estimate_high))
      .sort((a, b) => b.answered_at!.localeCompare(a.answered_at!))[0];
    return {
      watch,
      photos: demo.photos.filter((p) => p.watch_id === id),
      documents: demo.documents.filter((d) => d.watch_id === id),
      service: demo.service.filter((s) => s.watch_id === id).sort((a, b) => b.service_date.localeCompare(a.service_date)),
      requests,
      estimate: answered ? { watch_id: id, estimate_low: answered.estimate_low, estimate_high: answered.estimate_high, answered_at: answered.answered_at! } : null,
    };
  }
  const [watch, photos, documents, service, requests, estimate] = await Promise.all([
    supabase.from('watches').select('*').eq('id', id).single().then(check),
    supabase.from('watch_photos').select('*').eq('watch_id', id).order('is_primary', { ascending: false }).order('created_at').then(check),
    supabase.from('watch_documents').select('*').eq('watch_id', id).order('created_at', { ascending: false }).then(check),
    supabase.from('service_events').select('*').eq('watch_id', id).order('service_date', { ascending: false }).then(check),
    supabase.from('requests').select('*').eq('watch_id', id).order('created_at', { ascending: false }).then(check),
    supabase.from('watch_latest_estimate').select('*').eq('watch_id', id).maybeSingle().then(check),
  ]);
  const paths = [...(photos as WatchPhoto[]).map((p) => p.storage_path), ...(documents as WatchDocument[]).map((d) => d.storage_path!).filter(Boolean)];
  const urls = await signedUrls(paths);
  return {
    watch: watch as Watch,
    photos: (photos as WatchPhoto[]).map((p) => ({ ...p, url: urls[p.storage_path] })),
    documents: (documents as WatchDocument[]).map((d) => ({ ...d, url: d.storage_path ? urls[d.storage_path] : undefined })),
    service: service as ServiceEvent[],
    requests: requests as WatchRequest[],
    estimate: estimate as Estimate | null,
  };
}

export type NewWatch = {
  member_id: string;
  brand: string;
  model: string;
  reference: string;
  serial: string;
  purchase_date: string | null;
  price_paid: number | null;
  purchased_at_simmons: boolean;
  notes: string;
};

/** Puts the watch in the first empty winder slot. */
export async function createWatch(input: NewWatch): Promise<string> {
  const { serial, ...fields } = input;
  if (isDemo) {
    const id = 'w' + uid();
    const used = new Set(demo.watches.map((w) => w.winder_slot));
    let slot = 0;
    while (used.has(slot)) slot++;
    demo.watches.push({ ...fields, id, has_serial: !!serial.trim(), winder_slot: slot, created_at: new Date().toISOString(), photo: null });
    if (serial.trim()) demo.serials[id] = serial.trim();
    return id;
  }
  const slots = check(await supabase.from('watches').select('winder_slot').eq('member_id', input.member_id)) as { winder_slot: number | null }[];
  const used = new Set(slots.map((s) => s.winder_slot));
  let slot = 0;
  while (used.has(slot)) slot++;
  const row = check(await supabase.from('watches').insert({ ...fields, winder_slot: slot }).select('id').single()) as { id: string };
  if (serial.trim()) check(await supabase.rpc('set_watch_serial', { p_watch: row.id, p_serial: serial }));
  return row.id;
}

export async function updateWatch(id: string, fields: Partial<Omit<NewWatch, 'serial' | 'member_id'>>, serial?: string) {
  if (isDemo) {
    const w = demo.watches.find((x) => x.id === id)!;
    Object.assign(w, fields);
    if (serial !== undefined) { demo.serials[id] = serial.trim(); w.has_serial = !!serial.trim(); }
    return;
  }
  if (Object.keys(fields).length) check(await supabase.from('watches').update(fields).eq('id', id));
  if (serial !== undefined) check(await supabase.rpc('set_watch_serial', { p_watch: id, p_serial: serial }));
}

export async function deleteWatch(id: string, memberId: string) {
  if (isDemo) {
    demo.watches = demo.watches.filter((w) => w.id !== id);
    return;
  }
  const bucket = supabase.storage.from(BUCKET);
  const { data: files } = await bucket.list(`${memberId}/${id}`);
  if (files?.length) await bucket.remove(files.map((f) => `${memberId}/${id}/${f.name}`));
  check(await supabase.from('watches').delete().eq('id', id));
}

export async function revealSerial(watchId: string): Promise<string | null> {
  if (isDemo) return demo.serials[watchId] ?? null;
  return check(await supabase.rpc('reveal_watch_serial', { p_watch: watchId })) as string | null;
}

/** Uploads an already-cleaned JPEG (see photos.ts). The first photo becomes the winder photo. */
export async function addPhoto(memberId: string, watchId: string, file: { uri: string; data: ArrayBuffer }, crop: Crop): Promise<void> {
  if (isDemo) {
    const first = !demo.photos.some((p) => p.watch_id === watchId);
    demo.photos.push({ id: uid(), watch_id: watchId, storage_path: '', crop, is_primary: first, url: file.uri });
    return;
  }
  const path = `${memberId}/${watchId}/${uid()}.jpg`;
  const up = await supabase.storage.from(BUCKET).upload(path, file.data, { contentType: 'image/jpeg', upsert: false });
  if (up.error) throw new Error(up.error.message);
  const existing = check(await supabase.from('watch_photos').select('id').eq('watch_id', watchId).limit(1)) as unknown[];
  check(await supabase.from('watch_photos').insert({ watch_id: watchId, storage_path: path, crop, is_primary: existing.length === 0 }));
}

export async function setPrimaryPhoto(watchId: string, photoId: string) {
  if (isDemo) {
    demo.photos.forEach((p) => { if (p.watch_id === watchId) p.is_primary = p.id === photoId; });
    return;
  }
  check(await supabase.from('watch_photos').update({ is_primary: false }).eq('watch_id', watchId).eq('is_primary', true));
  check(await supabase.from('watch_photos').update({ is_primary: true }).eq('id', photoId));
}

export async function updatePhotoCrop(photoId: string, crop: Crop) {
  if (isDemo) return void Object.assign(demo.photos.find((p) => p.id === photoId)!, { crop });
  check(await supabase.from('watch_photos').update({ crop }).eq('id', photoId));
}

export async function deletePhoto(photo: WatchPhoto) {
  if (isDemo) {
    demo.photos = demo.photos.filter((p) => p.id !== photo.id);
    return;
  }
  await supabase.storage.from(BUCKET).remove([photo.storage_path]);
  check(await supabase.from('watch_photos').delete().eq('id', photo.id));
}

export async function addDocument(
  memberId: string,
  watchId: string,
  doc: { type: DocumentType; title: string; warranty_expires_on: string | null },
  file?: { uri: string; data: ArrayBuffer },
) {
  if (isDemo) {
    demo.documents.push({ id: uid(), watch_id: watchId, storage_path: null, created_at: new Date().toISOString(), url: file?.uri, ...doc });
    return;
  }
  let storage_path: string | null = null;
  if (file) {
    storage_path = `${memberId}/${watchId}/doc-${uid()}.jpg`;
    const up = await supabase.storage.from(BUCKET).upload(storage_path, file.data, { contentType: 'image/jpeg' });
    if (up.error) throw new Error(up.error.message);
  }
  check(await supabase.from('watch_documents').insert({ watch_id: watchId, storage_path, ...doc }));
}

export async function addServiceEvent(e: { watch_id: string; service_date: string; type: ServiceType; done_by_simmons: boolean; notes: string }) {
  if (isDemo) return void demo.service.push({ id: uid(), ...e });
  check(await supabase.from('service_events').insert(e));
}

// ---------------------------------------------------------------------------
// Wishlist
// ---------------------------------------------------------------------------

export async function listWishlist(memberId: string): Promise<WishlistItem[]> {
  if (isDemo) return [...demo.wishlist];
  return check(await supabase.from('wishlist_items').select('*').eq('member_id', memberId).order('created_at')) as WishlistItem[];
}
export async function addWishlistItem(item: Omit<WishlistItem, 'id'>) {
  if (isDemo) return void demo.wishlist.push({ id: uid(), ...item });
  check(await supabase.from('wishlist_items').insert(item));
}
export async function removeWishlistItem(id: string) {
  if (isDemo) return void (demo.wishlist = demo.wishlist.filter((i) => i.id !== id));
  check(await supabase.from('wishlist_items').delete().eq('id', id));
}

// ---------------------------------------------------------------------------
// Requests, reservations, RSVPs
// ---------------------------------------------------------------------------

export async function createRequest(r: {
  member_id: string; watch_id: string; type: RequestType; condition: string; has_box: boolean | null; has_papers: boolean | null; member_note: string;
}) {
  if (isDemo) {
    demo.requests.unshift({ ...r, id: uid(), status: 'sent', staff_reply: null, estimate_low: null, estimate_high: null, answered_at: null, created_at: new Date().toISOString() });
    return;
  }
  check(await supabase.from('requests').insert(r));
}

export async function listMyRequests(memberId: string): Promise<{ requests: WatchRequest[]; reservations: Reservation[] }> {
  if (isDemo) {
    return {
      requests: demo.requests.map((r) => ({ ...r, watch: demo.watches.find((w) => w.id === r.watch_id) })),
      reservations: [...demo.reservations],
    };
  }
  const [requests, reservations] = await Promise.all([
    supabase.from('requests').select('*, watch:watches(brand, model, reference)').eq('member_id', memberId).order('created_at', { ascending: false }).then(check),
    supabase.from('reservations').select('*').eq('member_id', memberId).order('created_at', { ascending: false }).then(check),
  ]);
  return { requests: requests as WatchRequest[], reservations: reservations as Reservation[] };
}

export async function closeRequest(id: string) {
  if (isDemo) return void Object.assign(demo.requests.find((r) => r.id === id)!, { status: 'closed' });
  check(await supabase.from('requests').update({ status: 'closed' }).eq('id', id));
}

export async function createReservation(r: {
  member_id: string; wc_product_id: number; product_name: string; preferred_date: string; preferred_window: ReservationWindow; member_note: string;
}) {
  if (isDemo) {
    demo.reservations.unshift({ ...r, id: uid(), status: 'requested', suggested_date: null, suggested_window: null, staff_note: null, created_at: new Date().toISOString() });
    return;
  }
  check(await supabase.from('reservations').insert(r));
}

export async function cancelReservation(id: string) {
  if (isDemo) return void Object.assign(demo.reservations.find((r) => r.id === id)!, { status: 'cancelled' });
  check(await supabase.from('reservations').update({ status: 'cancelled' }).eq('id', id));
}

export async function acceptSuggestedTime(r: Reservation) {
  const fields = { status: 'confirmed' as ReservationStatus, preferred_date: r.suggested_date!, preferred_window: r.suggested_window! };
  if (isDemo) return void Object.assign(demo.reservations.find((x) => x.id === r.id)!, fields);
  check(await supabase.from('reservations').update(fields).eq('id', r.id));
}

export async function listMyRsvps(memberId: string): Promise<Rsvp[]> {
  if (isDemo) return [...demo.rsvps];
  return check(await supabase.from('event_rsvps').select('*').eq('member_id', memberId)) as Rsvp[];
}

export async function setRsvp(memberId: string, e: WpEvent, going: boolean, guests = 0) {
  const row = { member_id: memberId, wp_event_id: e.id, event_title: e.title, event_start: e.start, guests, status: going ? 'going' : 'cancelled' };
  if (isDemo) {
    demo.rsvps = demo.rsvps.filter((r) => r.wp_event_id !== e.id);
    demo.rsvps.push({ id: uid(), member_id: memberId, wp_event_id: e.id, guests, status: row.status as Rsvp['status'] });
    return;
  }
  check(await supabase.from('event_rsvps').upsert(row, { onConflict: 'member_id,wp_event_id' }));
}

// ---------------------------------------------------------------------------
// Website content (WordPress / WooCommerce through the `content` function)
// ---------------------------------------------------------------------------

async function content<T>(params: Record<string, string>): Promise<T> {
  const qs = new URLSearchParams(params).toString();
  const { data, error } = await supabase.functions.invoke(`content?${qs}`, { method: 'GET' });
  if (error) throw new Error('Could not load from the Simmons website. Try again in a moment.');
  return data as T;
}

export type ProductList = 'new-arrivals' | 'watches' | 'swag';
export async function listProducts(list: ProductList): Promise<Product[]> {
  if (isDemo) return demoProducts[list];
  return content<Product[]>({ kind: 'products', list });
}
export async function listEvents(): Promise<WpEvent[]> {
  if (isDemo) return demoEvents;
  return content<WpEvent[]>({ kind: 'events' });
}
// Learn shows the Simmons Journal's watch articles plus the guides that ship with
// the app (src/content/guides.ts). A guide steps aside once the Journal has a post
// with the same slug. If the website can't be reached, the guides still show.
const guideArticles: ArticleDetail[] = guides.map((g) => {
  const body = markdownToBlocks(g.body);
  return {
    slug: g.slug, title: g.title, excerpt: g.excerpt, topic: g.topic, image: null, date: g.date,
    url: null, source: 'guide', readMinutes: readMinutes(body), body,
  };
});
const summary = ({ body: _body, ...a }: ArticleDetail): Article => a;

async function journalArticles(): Promise<Article[]> {
  if (isDemo) return demoJournal.map(summary);
  return content<Article[]>({ kind: 'articles' });
}

export async function listArticles(): Promise<Article[]> {
  let journal: Article[] = [];
  try {
    journal = await journalArticles();
  } catch (e) {
    if (!guideArticles.length) throw e;
  }
  const published = new Set(journal.map((a) => a.slug));
  return [...journal, ...guideArticles.filter((g) => !published.has(g.slug)).map(summary)]
    .sort((a, b) => b.date.localeCompare(a.date));
}

/** Videos from the Simmons YouTube channel for Learn. */
export async function listVideos(): Promise<Video[]> {
  if (isDemo) return demoVideos;
  return content<Video[]>({ kind: 'videos' });
}

export async function getArticle(slug: string): Promise<ArticleDetail> {
  const guide = guideArticles.find((g) => g.slug === slug);
  if (isDemo) {
    const found = demoJournal.find((a) => a.slug === slug) ?? guide;
    if (!found) throw new Error('That article isn’t available.');
    return found;
  }
  try {
    const found = await content<ArticleDetail | null>({ kind: 'article', slug });
    if (found) return found;
  } catch (e) {
    if (!guide) throw e;
  }
  if (!guide) throw new Error('That article isn’t available.');
  return guide;
}

// ---------------------------------------------------------------------------
// Staff
// ---------------------------------------------------------------------------

export async function listOpenRequests(): Promise<WatchRequest[]> {
  if (isDemo) {
    return demo.requests.filter((r) => r.status === 'sent' || r.status === 'in_review')
      .map((r) => ({ ...r, watch: demo.watches.find((w) => w.id === r.watch_id), member: demo.me }));
  }
  return check(
    await supabase.from('requests').select('*, watch:watches(brand, model, reference), member:members!requests_member_id_fkey(name, email)')
      .in('status', ['sent', 'in_review']).order('created_at'),
  ) as WatchRequest[];
}

export async function answerRequest(id: string, reply: { staff_reply: string; estimate_low: number | null; estimate_high: number | null }) {
  if (isDemo) {
    return void Object.assign(demo.requests.find((r) => r.id === id)!, { ...reply, status: 'answered', answered_at: new Date().toISOString() });
  }
  check(await supabase.from('requests').update({ ...reply, status: 'answered' }).eq('id', id));
}

export async function markInReview(id: string) {
  if (isDemo) return void Object.assign(demo.requests.find((r) => r.id === id)!, { status: 'in_review' });
  check(await supabase.from('requests').update({ status: 'in_review' }).eq('id', id));
}

export async function listOpenReservations(): Promise<Reservation[]> {
  if (isDemo) return demo.reservations.filter((r) => r.status === 'requested' || r.status === 'new_time_suggested').map((r) => ({ ...r, member: demo.me }));
  return check(
    await supabase.from('reservations').select('*, member:members!reservations_member_id_fkey(name, email)')
      .in('status', ['requested', 'new_time_suggested', 'confirmed']).order('preferred_date'),
  ) as Reservation[];
}

export async function updateReservation(id: string, fields: Partial<Pick<Reservation, 'status' | 'suggested_date' | 'suggested_window' | 'staff_note'>>) {
  if (isDemo) return void Object.assign(demo.reservations.find((r) => r.id === id)!, fields);
  check(await supabase.from('reservations').update(fields).eq('id', id));
}

export async function listMembers(): Promise<(Member & { watch_count: number })[]> {
  if (isDemo) return demo.members.map((m) => ({ ...m, watch_count: demo.watches.length }));
  const rows = check(await supabase.from('members').select('*, watches:watches!watches_member_id_fkey(count)').order('created_at', { ascending: false })) as (Member & { watches: { count: number }[] })[];
  return rows.map(({ watches, ...m }) => ({ ...m, watch_count: watches[0]?.count ?? 0 }));
}

export async function inviteMember(email: string, name: string) {
  if (isDemo) throw new Error('Demo mode: invites need Supabase connected.');
  const { data, error } = await supabase.functions.invoke('invite-member', { body: { email, name } });
  if (error) {
    const body = await (error as { context?: Response }).context?.json?.().catch(() => null);
    throw new Error(body?.error ?? error.message);
  }
  return data as { id: string; email: string };
}

export async function setMemberActive(id: string, active: boolean) {
  if (isDemo) return;
  check(await supabase.from('members').update({ deactivated_at: active ? null : new Date().toISOString() }).eq('id', id));
}

export async function wishlistDemand(): Promise<{ brand: string; model: string; reference: string; members: number }[]> {
  if (isDemo) return demo.wishlist.map((w) => ({ brand: w.brand, model: w.model, reference: w.reference, members: 1 }));
  return check(await supabase.from('wishlist_demand').select('*')) as { brand: string; model: string; reference: string; members: number }[];
}

// ---------------------------------------------------------------------------
// Drawers: paperwork across the whole vault
// ---------------------------------------------------------------------------

export type DrawerItem = WatchDocument & { watch: Pick<Watch, 'id' | 'brand' | 'model'> };

export async function listVaultDocuments(memberId: string): Promise<{ documents: DrawerItem[]; service: (ServiceEvent & { watch: Pick<Watch, 'id' | 'brand' | 'model'> })[] }> {
  if (isDemo) {
    const wOf = (id: string) => { const w = demo.watches.find((x) => x.id === id)!; return { id: w.id, brand: w.brand, model: w.model }; };
    return {
      documents: demo.documents.filter((d) => demo.watches.some((w) => w.id === d.watch_id)).map((d) => ({ ...d, watch: wOf(d.watch_id) })),
      service: demo.service.filter((s) => demo.watches.some((w) => w.id === s.watch_id)).map((s) => ({ ...s, watch: wOf(s.watch_id) })),
    };
  }
  const [documents, service] = await Promise.all([
    supabase.from('watch_documents').select('*, watch:watches!inner(id, brand, model, member_id)').eq('watch.member_id', memberId).order('created_at', { ascending: false }).then(check),
    supabase.from('service_events').select('*, watch:watches!inner(id, brand, model, member_id)').eq('watch.member_id', memberId).order('service_date', { ascending: false }).then(check),
  ]);
  const docs = documents as DrawerItem[];
  const urls = await signedUrls(docs.map((d) => d.storage_path!).filter(Boolean));
  return {
    documents: docs.map((d) => ({ ...d, url: d.storage_path ? urls[d.storage_path] : undefined })),
    service: service as (ServiceEvent & { watch: Pick<Watch, 'id' | 'brand' | 'model'> })[],
  };
}
