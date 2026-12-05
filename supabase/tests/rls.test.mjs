import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import fs from 'node:fs';

// Runs the migrations in PGlite (Postgres in WASM) with small stand-ins for
// Supabase's auth, storage and vault schemas, then checks the access rules.
// Usage: npm run test:db
const db = new PGlite({ extensions: { pgcrypto } });
const stub = `
create role anon nologin; create role authenticated nologin; create role service_role nologin;
create schema extensions;
create schema auth;
create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create function auth.role() returns text language sql stable as $$ select nullif(current_setting('request.jwt.claim.role', true), '') $$;
create schema storage;
create table storage.buckets (id text primary key, name text, public bool, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text); alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name,'/'),1)-1] $$;
create schema vault;
create view vault.decrypted_secrets as select 'serial_key'::text as name, 'test-key-123'::text as decrypted_secret;
grant usage on schema public, auth, storage, extensions to authenticated, anon;
grant execute on all functions in schema auth to authenticated;
`;
await db.exec(stub);
const dir = new URL("../migrations/", import.meta.url);
let sql = fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort().map((f) => fs.readFileSync(new URL(f, dir), "utf8")).join("\n");
await db.exec(sql);
// In PGlite session_user is always postgres; make "trusted" a test switch instead.
await db.exec(`create or replace function public.is_trusted_caller() returns boolean language sql stable as $$
  select coalesce(current_setting('test.trusted', true), '') = 'on' or coalesce(auth.role(), '') = 'service_role' $$;
  grant all on all tables in schema public to authenticated; grant all on storage.objects to authenticated;
  grant usage on schema vault to postgres;`);

const ids = { owner: '00000000-0000-0000-0000-000000000001', alice: '00000000-0000-0000-0000-00000000000a', bob: '00000000-0000-0000-0000-00000000000b', staff: '00000000-0000-0000-0000-00000000000s'.replace('s','5') };
for (const [n, id] of Object.entries(ids)) await db.query(`insert into auth.users (id, email, raw_user_meta_data) values ($1, $2, $3)`, [id, n + '@x.com', { name: n }]);
await db.exec(`set test.trusted = 'on'; update members set role='owner' where email='owner@x.com'; update members set role='staff' where email='staff@x.com'; set test.trusted = 'off';`);

async function as(who, fn) {
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${ids[who]}', false); select set_config('request.jwt.claim.role', 'authenticated', false);`);
  try { return await fn(); } finally { await db.exec('reset role'); }
}
let pass = 0, fail = 0;
async function expect(name, fn, ok) {
  try { const r = await fn(); if (ok(r)) { pass++; console.log('ok  ', name); } else { fail++; console.log('FAIL', name, JSON.stringify(r)); } }
  catch (e) { if (ok(e)) { pass++; console.log('ok  ', name, '(' + e.message + ')'); } else { fail++; console.log('FAIL', name, e.message); } }
}
const isErr = (r) => r instanceof Error;
const rows = (r) => r.rows;

const w = await as('alice', () => db.query(`insert into watches (member_id, brand, model, has_serial) values ($1, 'Omega', 'Speedmaster', true) returning *`, [ids.alice]));
const wid = w.rows[0].id;
await expect('insert forces has_serial=false, sets created_by', async () => w.rows[0], (r) => r.has_serial === false && r.created_by === ids.alice);
await expect('alice cannot insert watch for bob', () => as('alice', () => db.query(`insert into watches (member_id, brand) values ($1, 'X')`, [ids.bob])), isErr);
await expect('bob cannot see alice watch', () => as('bob', () => db.query(`select * from watches`)), (r) => r.rows.length === 0);
await expect('staff can see alice watch', () => as('staff', () => db.query(`select * from watches`)), (r) => r.rows.length === 1);
await expect('staff cannot edit alice watch', () => as('staff', () => db.query(`update watches set brand='Rolex' returning id`)), (r) => r.rows.length === 0);
await expect('owner (admin+) can add watch for alice', () => as('owner', () => db.query(`insert into watches (member_id, brand) values ($1, 'Tudor') returning id`, [ids.alice])), (r) => r.rows.length === 1);
await expect('alice sets serial', () => as('alice', () => db.query(`select set_watch_serial($1, 'ABC123')`, [wid])), (r) => !isErr(r));
await expect('has_serial now true', () => as('alice', () => db.query(`select has_serial from watches where id=$1`, [wid])), (r) => r.rows[0].has_serial === true);
await expect('alice cannot flip has_serial directly', () => as('alice', () => db.query(`update watches set has_serial=false where id=$1 returning has_serial`, [wid])), (r) => r.rows[0].has_serial === true);
await expect('alice cannot read watch_serials table', () => as('alice', () => db.query(`select * from watch_serials`)), (r) => isErr(r) || r.rows.length === 0);
await expect('alice reveals serial', () => as('alice', () => db.query(`select reveal_watch_serial($1) s`, [wid])), (r) => r.rows[0].s === 'ABC123');
await expect('bob cannot reveal', () => as('bob', () => db.query(`select reveal_watch_serial($1) s`, [wid])), isErr);
await expect('bob cannot set serial', () => as('bob', () => db.query(`select set_watch_serial($1, 'X')`, [wid])), isErr);
await expect('staff reveals serial', () => as('staff', () => db.query(`select reveal_watch_serial($1) s`, [wid])), (r) => r.rows[0].s === 'ABC123');
await expect('staff view logged, alice can see log', () => as('alice', () => db.query(`select * from serial_access_log`)), (r) => r.rows.length === 1 && r.rows[0].viewed_by === ids.staff);
await expect('alice own view not logged', async () => (await db.query(`select count(*)::int c from serial_access_log`)).rows[0].c, (c) => c === 1);
await expect('ciphertext is not plaintext', async () => (await db.query(`select encode(ciphertext,'escape') c from watch_serials`)).rows[0].c, (c) => !c.includes('ABC123'));

await expect('alice cannot change own role', () => as('alice', () => db.query(`update members set role='owner' where id=$1`, [ids.alice])), isErr);
await expect('alice can change own name', () => as('alice', () => db.query(`update members set name='Alice A' where id=$1 returning name`, [ids.alice])), (r) => r.rows[0].name === 'Alice A');
await expect('alice sees only herself in members', () => as('alice', () => db.query(`select * from members`)), (r) => r.rows.length === 1);
await expect('staff cannot promote alice', () => as('staff', () => db.query(`update members set role='staff' where id=$1 returning id`, [ids.alice])), (r) => isErr(r) || r.rows.length === 0);

const rq = await as('alice', () => db.query(`insert into requests (member_id, watch_id, type, status, estimate_low) values ($1,$2,'valuation','answered', 99999) returning *`, [ids.alice, wid]));
await expect('member request forced to sent, no estimate', async () => rq.rows[0], (r) => r.status === 'sent' && r.estimate_low === null);
await expect('bob cannot request on alice watch', () => as('bob', () => db.query(`insert into requests (member_id, watch_id, type) values ($1,$2,'trade_in')`, [ids.bob, wid])), isErr);
await expect('alice cannot answer own request', () => as('alice', () => db.query(`update requests set status='answered', estimate_low=1 where id=$1`, [rq.rows[0].id])), isErr);
await expect('staff answers request', () => as('staff', () => db.query(`update requests set status='answered', estimate_low=8000, estimate_high=9500, staff_reply='Nice' where id=$1 returning *`, [rq.rows[0].id])), (r) => r.rows[0].answered_by === ids.staff && r.rows[0].answered_at);
await expect('latest estimate view for alice', () => as('alice', () => db.query(`select * from watch_latest_estimate`)), (r) => r.rows.length === 1 && Number(r.rows[0].estimate_high) === 9500);
await expect('bob sees no estimates', () => as('bob', () => db.query(`select * from watch_latest_estimate`)), (r) => r.rows.length === 0);
await expect('alice can close request', () => as('alice', () => db.query(`update requests set status='closed' where id=$1 returning status`, [rq.rows[0].id])), (r) => r.rows[0].status === 'closed');

const rv = await as('alice', () => db.query(`insert into reservations (member_id, wc_product_id, product_name, preferred_date, preferred_window, status) values ($1, 42, 'Seamaster', '2027-01-10', 'morning', 'confirmed') returning *`, [ids.alice]));
await expect('reservation forced to requested', async () => rv.rows[0].status, (s) => s === 'requested');
await expect('alice cannot confirm own reservation', () => as('alice', () => db.query(`update reservations set status='confirmed' where id=$1`, [rv.rows[0].id])), isErr);
await expect('staff suggests new time', () => as('staff', () => db.query(`update reservations set status='new_time_suggested', suggested_date='2027-01-11', suggested_window='afternoon' where id=$1 returning handled_by`, [rv.rows[0].id])), (r) => r.rows[0].handled_by === ids.staff);
await expect('alice accepts suggested time', () => as('alice', () => db.query(`update reservations set status='confirmed', preferred_date=suggested_date, preferred_window=suggested_window where id=$1 returning status`, [rv.rows[0].id])), (r) => r.rows[0].status === 'confirmed');

await as('alice', () => db.query(`insert into wishlist_items (member_id, brand, model, reference) values ($1, 'rolex', 'Daytona', '126500ln')`, [ids.alice]));
await as('bob', () => db.query(`insert into wishlist_items (member_id, brand, model, reference) values ($1, 'Rolex ', 'Daytona', '126500LN')`, [ids.bob]));
await expect('staff demand list merges', () => as('staff', () => db.query(`select * from wishlist_demand`)), (r) => r.rows.length === 1 && Number(r.rows[0].members) === 2);
await expect('bob sees only own wishlist', () => as('bob', () => db.query(`select * from wishlist_items`)), (r) => r.rows.length === 1);

await expect('staff can log service on alice watch', () => as('staff', () => db.query(`insert into service_events (watch_id, service_date, type, done_by_simmons) values ($1, '2026-11-01', 'cleaning', true) returning id`, [wid])), (r) => r.rows.length === 1);
await expect('bob cannot add photo to alice watch', () => as('bob', () => db.query(`insert into watch_photos (watch_id, storage_path) values ($1, 'x')`, [wid])), isErr);
await expect('alice storage path ok', () => as('alice', () => db.query(`insert into storage.objects (bucket_id, name) values ('vault', $1) returning id`, [ids.alice + '/' + wid + '/a.jpg'])), (r) => r.rows.length === 1);
await expect('alice cannot write into bob folder', () => as('alice', () => db.query(`insert into storage.objects (bucket_id, name) values ('vault', $1)`, [ids.bob + '/x/a.jpg'])), isErr);
await expect('bob cannot list alice files', () => as('bob', () => db.query(`select * from storage.objects`)), (r) => r.rows.length === 0);

await db.exec(`set test.trusted='on'; update members set deactivated_at=now() where id='${ids.alice}'; set test.trusted='off';`);
await expect('deactivated alice sees no watches', () => as('alice', () => db.query(`select * from watches`)), (r) => r.rows.length === 0);
await db.exec(`delete from auth.users where id='${ids.alice}'`);
await expect('deleting user cascades', async () => (await db.query(`select (select count(*) from watches)::int w, (select count(*) from requests)::int r, (select count(*) from serial_access_log)::int l`)).rows[0], (r) => r.w === 0 && r.r === 0 && r.l === 0);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
