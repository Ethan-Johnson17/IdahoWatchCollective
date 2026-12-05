import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';

export const cors = {
  'Access-Control-Allow-Origin': Deno.env.get('APP_URL') ?? '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

export function json(body: unknown, status = 200, extra: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json', ...extra },
  });
}

export function adminClient(): SupabaseClient {
  return createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });
}

/** The signed-in caller and their member row, or null. */
export async function caller(req: Request) {
  const token = req.headers.get('Authorization')?.replace(/^Bearer /, '');
  if (!token) return null;
  const admin = adminClient();
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return null;
  const { data: member } = await admin
    .from('members')
    .select('id, name, email, role, deactivated_at')
    .eq('id', data.user.id)
    .single();
  if (!member || member.deactivated_at) return null;
  return { user: data.user, member: member as { id: string; name: string; email: string; role: Role } };
}

export type Role = 'member' | 'staff' | 'admin' | 'owner';
const rank: Record<Role, number> = { member: 0, staff: 1, admin: 2, owner: 3 };
export const atLeast = (role: Role, min: Role) => rank[role] >= rank[min];
