export const money = (n: number | null | undefined) =>
  n == null ? '' : '$' + Number(n).toLocaleString('en-US', { maximumFractionDigits: 0 });

export const estimateText = (low: number | null, high: number | null) => {
  if (low == null && high == null) return '';
  if (low != null && high != null && low !== high) return `${money(low)} – ${money(high)}`;
  return money(high ?? low);
};

/** Dates stored as YYYY-MM-DD are shown without a timezone shift. */
export const day = (d: string | null | undefined, opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' }) =>
  d ? new Date(d.length === 10 ? d + 'T12:00:00' : d).toLocaleDateString('en-US', opts) : '';

export const time = (d: string) => new Date(d).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

export const daysSince = (iso: string) => Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);

/** Business days (Mon–Fri) since a timestamp, for the request queue colors. */
export function businessDaysSince(iso: string) {
  const start = new Date(iso);
  const now = new Date();
  let n = 0;
  for (const d = new Date(start); d < now; d.setDate(d.getDate() + 1)) {
    const wd = d.getDay();
    if (d.toDateString() !== start.toDateString() && wd !== 0 && wd !== 6) n++;
  }
  return n;
}

export const watchName = (w: { brand: string; model?: string; reference?: string }) =>
  [w.brand, w.model].filter(Boolean).join(' ');

export const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Accepts MM/DD/YYYY, M/D/YY or YYYY-MM-DD. Returns YYYY-MM-DD, null for blank, or undefined if invalid. */
export function parseDateInput(s: string): string | null | undefined {
  const t = s.trim();
  if (!t) return null;
  let y: number, m: number, d: number;
  let match = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (match) [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  else if ((match = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/))) {
    [m, d, y] = [Number(match[1]), Number(match[2]), Number(match[3])];
    if (y < 100) y += y > 50 ? 1900 : 2000;
  } else return undefined;
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return undefined;
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/** YYYY-MM-DD → MM/DD/YYYY for editing. */
export const toDateInput = (iso: string | null) => (iso ? `${iso.slice(5, 7)}/${iso.slice(8, 10)}/${iso.slice(0, 4)}` : '');

type Tone = 'neutral' | 'good' | 'warn' | 'bad';
export const statusText: Record<string, { text: string; tone: Tone }> = {
  // requests
  sent: { text: 'Sent', tone: 'neutral' },
  in_review: { text: 'In review', tone: 'warn' },
  answered: { text: 'Answered', tone: 'good' },
  closed: { text: 'Closed', tone: 'neutral' },
  // reservations
  requested: { text: 'Requested', tone: 'neutral' },
  confirmed: { text: 'Confirmed', tone: 'good' },
  new_time_suggested: { text: 'New time suggested', tone: 'warn' },
  declined: { text: 'Not available', tone: 'bad' },
  cancelled: { text: 'Cancelled', tone: 'neutral' },
};
