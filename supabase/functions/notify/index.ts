// Called by Supabase Database Webhooks on INSERT/UPDATE of `requests` and
// `reservations`. Emails the store manager about new requests and the member
// when staff answer. Emails never include serial numbers or prices paid.
//
// Secrets: RESEND_API_KEY, EMAIL_FROM (e.g. "Idaho Watch Collective <collective@simmonsfinejewelry.com>"),
//          STAFF_NOTIFY_EMAIL, APP_URL, WEBHOOK_SECRET
// The webhook must send the header  x-webhook-secret: <WEBHOOK_SECRET>
import { adminClient, json } from '../_shared/http.ts';

type Payload = {
  type: 'INSERT' | 'UPDATE' | 'DELETE';
  table: string;
  // deno-lint-ignore no-explicit-any
  record: any;
  // deno-lint-ignore no-explicit-any
  old_record: any;
};

const APP_URL = Deno.env.get('APP_URL') ?? '';
const WINDOWS: Record<string, string> = { morning: 'morning (10–12)', midday: 'midday (12–2)', afternoon: 'afternoon (2–5)' };
const money = (n: number | null) => (n == null ? '' : '$' + Number(n).toLocaleString('en-US', { maximumFractionDigits: 0 }));
const day = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

async function send(to: string, subject: string, lines: string[]) {
  const text = lines.join('\n\n');
  const html = lines.map((l) => `<p style="font-family:Georgia,serif;font-size:16px;line-height:1.5;color:#14213d">${escape(l)}</p>`).join('');
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: Deno.env.get('EMAIL_FROM'), to, subject, text, html }),
  });
  if (!res.ok) console.error('Email failed', res.status, await res.text());
}
const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');

Deno.serve(async (req) => {
  if (req.headers.get('x-webhook-secret') !== Deno.env.get('WEBHOOK_SECRET')) return json({ error: 'Forbidden' }, 403);
  const p: Payload = await req.json();
  const r = p.record;
  const old = p.old_record ?? {};
  const db = adminClient();

  const { data: member } = await db.from('members').select('name, email').eq('id', r.member_id).single();
  if (!member) return json({ skipped: 'no member' });
  const first = (member.name || '').split(' ')[0] || 'there';
  const staffTo = Deno.env.get('STAFF_NOTIFY_EMAIL')!;

  if (p.table === 'requests') {
    const { data: w } = await db.from('watches').select('brand, model, reference').eq('id', r.watch_id).single();
    const watch = [w?.brand, w?.model, w?.reference && `(${w.reference})`].filter(Boolean).join(' ');
    const kind = r.type === 'valuation' ? 'valuation' : 'trade-in offer';

    if (p.type === 'INSERT') {
      await send(staffTo, `New ${kind} request: ${watch}`, [
        `${member.name || member.email} asked for a ${kind} on their ${watch}.`,
        `Condition: ${r.condition || 'not given'}. Box: ${yesNo(r.has_box)}. Papers: ${yesNo(r.has_papers)}.`,
        r.member_note ? `Note: ${r.member_note}` : '',
        `Reply in the admin screen: ${APP_URL}/admin`,
      ].filter(Boolean));
      await send(member.email, `We received your ${kind} request`, [
        `Hi ${first},`,
        `Thanks for sending your ${watch}. Our store manager will review it and reply within 5 business days.`,
        `You can check the status any time under My requests: ${APP_URL}/requests`,
        `— Simmons Fine Jewelry`,
      ]);
    } else if (p.type === 'UPDATE' && r.status === 'answered' && old.status !== 'answered') {
      const range = r.estimate_low || r.estimate_high
        ? (r.estimate_low && r.estimate_high && r.estimate_low !== r.estimate_high
          ? `${money(r.estimate_low)} – ${money(r.estimate_high)}`
          : money(r.estimate_high ?? r.estimate_low))
        : '';
      await send(member.email, `Your ${kind} for the ${watch}`, [
        `Hi ${first},`,
        range ? `Simmons' ${r.type === 'valuation' ? 'estimate' : 'offer'}: ${range}.` : '',
        r.staff_reply ?? '',
        `See the full reply on your watch: ${APP_URL}/watch/${r.watch_id}`,
        `— Simmons Fine Jewelry`,
      ].filter(Boolean));
    }
  }

  if (p.table === 'reservations') {
    if (p.type === 'INSERT') {
      await send(staffTo, `Reserve to view: ${r.product_name}`, [
        `${member.name || member.email} would like to see ${r.product_name} on ${day(r.preferred_date)}, ${WINDOWS[r.preferred_window]}.`,
        r.member_note ? `Note: ${r.member_note}` : '',
        `Confirm or suggest another time: ${APP_URL}/admin/reservations`,
      ].filter(Boolean));
    } else if (p.type === 'UPDATE' && r.status !== old.status) {
      const lines: Record<string, string[]> = {
        confirmed: [`You're confirmed to see the ${r.product_name} on ${day(r.preferred_date)}, ${WINDOWS[r.preferred_window]}. We'll have it ready for you.`],
        new_time_suggested: [
          `We can't make your requested time to see the ${r.product_name}. Could you come ${r.suggested_date ? day(r.suggested_date) : ''}, ${WINDOWS[r.suggested_window] ?? ''} instead?`,
          `Accept or change it here: ${APP_URL}/requests`,
        ],
        declined: [`We're sorry, the ${r.product_name} isn't available to view.`],
      };
      if (lines[r.status]) {
        await send(member.email, `Your viewing request: ${r.product_name}`, [
          `Hi ${first},`, ...lines[r.status], r.staff_note ?? '', `— Simmons Fine Jewelry`,
        ].filter(Boolean));
      }
      if (r.status === 'confirmed' && old.status === 'new_time_suggested') {
        await send(staffTo, `Time accepted: ${r.product_name}`, [
          `${member.name || member.email} accepted ${day(r.preferred_date)}, ${WINDOWS[r.preferred_window]}.`,
        ]);
      }
    }
  }
  return json({ ok: true });
});

const yesNo = (b: boolean | null) => (b == null ? 'not given' : b ? 'yes' : 'no');
