// Staff (admin or owner) invite a customer. Supabase sends the invite email
// (configure custom SMTP with Postmark or Resend in the dashboard), and the
// on_auth_user_created trigger creates their members row.
import { adminClient, atLeast, caller, cors, json } from '../_shared/http.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);

  const me = await caller(req);
  if (!me || !atLeast(me.member.role, 'admin')) return json({ error: 'Not allowed' }, 403);

  const { email, name } = await req.json().catch(() => ({}));
  const cleanEmail = String(email ?? '').trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanEmail)) return json({ error: 'A valid email is required' }, 400);

  const admin = adminClient();
  const { data: existing } = await admin.from('members').select('id').ilike('email', cleanEmail).maybeSingle();
  if (existing) return json({ error: 'That person is already a member' }, 409);

  const { data, error } = await admin.auth.admin.inviteUserByEmail(cleanEmail, {
    data: { name: String(name ?? '').trim(), invited_by: me.member.id },
    redirectTo: Deno.env.get('APP_URL'),
  });
  if (error) return json({ error: error.message }, 400);
  return json({ id: data.user?.id, email: cleanEmail });
});
