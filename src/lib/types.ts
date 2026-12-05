export type Role = 'member' | 'staff' | 'admin' | 'owner';
export const roleRank: Record<Role, number> = { member: 0, staff: 1, admin: 2, owner: 3 };
export const atLeast = (role: Role | undefined, min: Role) => !!role && roleRank[role] >= roleRank[min];

export type Member = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  membership: 'free';
  joined_at: string | null;
  deactivated_at: string | null;
  created_at: string;
};

/** Dial circle as fractions of the image: cx, cy of width/height, r of width. aspect = height / width. */
export type Crop = { cx: number; cy: number; r: number; aspect?: number };

export type WatchPhoto = { id: string; watch_id: string; storage_path: string; crop: Crop; is_primary: boolean; url?: string };

export type Watch = {
  id: string;
  member_id: string;
  brand: string;
  model: string;
  reference: string;
  has_serial: boolean;
  purchase_date: string | null;
  price_paid: number | null;
  purchased_at_simmons: boolean;
  winder_slot: number | null;
  notes: string;
  created_at: string;
  photo?: WatchPhoto | null;
};

export type DocumentType = 'box_and_papers' | 'receipt' | 'warranty_card' | 'service_record' | 'other';
export const documentLabels: Record<DocumentType, string> = {
  box_and_papers: 'Box and papers',
  receipt: 'Receipts',
  warranty_card: 'Warranty cards',
  service_record: 'Service records',
  other: 'Other',
};
export type WatchDocument = {
  id: string;
  watch_id: string;
  type: DocumentType;
  title: string;
  storage_path: string | null;
  warranty_expires_on: string | null;
  created_at: string;
  url?: string;
};

export type ServiceType = 'cleaning' | 'battery' | 'overhaul' | 'repair' | 'other';
export type ServiceEvent = {
  id: string;
  watch_id: string;
  service_date: string;
  type: ServiceType;
  done_by_simmons: boolean;
  notes: string;
};

export type WishlistItem = { id: string; member_id: string; brand: string; model: string; reference: string; notes: string };

export type RequestType = 'valuation' | 'trade_in';
export type RequestStatus = 'sent' | 'in_review' | 'answered' | 'closed';
export type WatchRequest = {
  id: string;
  member_id: string;
  watch_id: string;
  type: RequestType;
  condition: string;
  has_box: boolean | null;
  has_papers: boolean | null;
  member_note: string;
  status: RequestStatus;
  staff_reply: string | null;
  estimate_low: number | null;
  estimate_high: number | null;
  answered_at: string | null;
  created_at: string;
  watch?: Pick<Watch, 'brand' | 'model' | 'reference'>;
  member?: Pick<Member, 'name' | 'email'>;
};

export type ReservationWindow = 'morning' | 'midday' | 'afternoon';
export const windowLabels: Record<ReservationWindow, string> = {
  morning: 'Morning (10–12)',
  midday: 'Midday (12–2)',
  afternoon: 'Afternoon (2–5)',
};
export type ReservationStatus = 'requested' | 'confirmed' | 'new_time_suggested' | 'declined' | 'cancelled' | 'closed';
export type Reservation = {
  id: string;
  member_id: string;
  wc_product_id: number;
  product_name: string;
  preferred_date: string;
  preferred_window: ReservationWindow;
  member_note: string;
  status: ReservationStatus;
  suggested_date: string | null;
  suggested_window: ReservationWindow | null;
  staff_note: string | null;
  created_at: string;
  member?: Pick<Member, 'name' | 'email'>;
};

export type Rsvp = { id: string; member_id: string; wp_event_id: number; guests: number; status: 'going' | 'cancelled' };

export type Estimate = { watch_id: string; estimate_low: number | null; estimate_high: number | null; answered_at: string };

// Content read from WordPress via the `content` edge function
export type Product = {
  id: number;
  name: string;
  price: number | null;
  regularPrice: number | null;
  onSale: boolean;
  inStock: boolean;
  inStoreOnly: boolean;
  image: string | null;
  images: string[];
  permalink: string;
  shortDescription: string;
  categories: string[];
  dateCreated: string;
};
export type WpEvent = {
  id: number;
  title: string;
  start: string;
  end: string | null;
  allDay: boolean;
  place: string;
  summary: string;
  image: string | null;
  url: string;
};
export type Article = { id: number; title: string; excerpt: string; topic: string; image: string | null; date: string; url: string };
