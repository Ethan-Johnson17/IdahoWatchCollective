// A member deletes their own account and everything in it (Apple guideline
// 5.1.1(v)). Rows go by ON DELETE CASCADE from auth.users; files are removed here.
import { adminClient, caller, cors, json } from '../_shared/http.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);

  const me = await caller(req);
  if (!me) return json({ error: 'Not signed in' }, 401);
  if (me.member.role === 'owner') return json({ error: 'Transfer ownership before deleting the owner account' }, 400);

  const admin = adminClient();
  const bucket = admin.storage.from('vault');

  // Files live at <member_id>/<watch_id>/<file>.
  const { data: folders } = await bucket.list(me.member.id, { limit: 1000 });
  const paths: string[] = [];
  for (const folder of folders ?? []) {
    const { data: files } = await bucket.list(`${me.member.id}/${folder.name}`, { limit: 1000 });
    for (const f of files ?? []) paths.push(`${me.member.id}/${folder.name}/${f.name}`);
  }
  for (let i = 0; i < paths.length; i += 100) {
    const { error } = await bucket.remove(paths.slice(i, i + 100));
    if (error) return json({ error: 'Could not remove files: ' + error.message }, 500);
  }

  const { error } = await admin.auth.admin.deleteUser(me.member.id);
  if (error) return json({ error: error.message }, 500);
  return json({ deleted: true, files: paths.length });
});
