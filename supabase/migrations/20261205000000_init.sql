-- Idaho Watch Collective — initial schema (MVP)
--
-- Nine member-facing tables from the spec, plus two security tables:
--   watch_serials       encrypted serial numbers, readable only through functions
--   serial_access_log   one row each time staff reveal a member's serial
--
-- Products, events and articles are NOT stored here. They stay in WordPress /
-- WooCommerce and are read through the `content` edge function.

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------

create type public.member_role as enum ('member', 'staff', 'admin', 'owner');
create type public.membership_level as enum ('free');  -- a paid tier can be added later with ALTER TYPE
create type public.service_type as enum ('cleaning', 'battery', 'overhaul', 'repair', 'other');
create type public.document_type as enum ('box_and_papers', 'receipt', 'warranty_card', 'service_record', 'other');
create type public.request_type as enum ('valuation', 'trade_in');
create type public.request_status as enum ('sent', 'in_review', 'answered', 'closed');
create type public.reservation_window as enum ('morning', 'midday', 'afternoon');
create type public.reservation_status as enum ('requested', 'confirmed', 'new_time_suggested', 'declined', 'cancelled', 'closed');
create type public.rsvp_status as enum ('going', 'cancelled');

-- ---------------------------------------------------------------------------
-- Shared helpers
-- ---------------------------------------------------------------------------

-- True for the SQL editor, migrations and edge functions using the service
-- role. Guard triggers let these through so staff tooling and bootstrap work.
create or replace function public.is_trusted_caller()
returns boolean language sql stable as $$
  select session_user <> 'authenticator' or coalesce(auth.role(), '') = 'service_role'
$$;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- members
-- ---------------------------------------------------------------------------

create table public.members (
  id           uuid primary key references auth.users (id) on delete cascade,
  name         text not null default '',
  email        text not null,
  phone        text,
  role         public.member_role not null default 'member',
  membership   public.membership_level not null default 'free',
  invited_by   uuid references public.members (id) on delete set null,
  joined_at    timestamptz,            -- set on first sign-in
  deactivated_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create unique index members_email_key on public.members (lower(email));
create trigger members_touch before update on public.members
  for each row execute function public.touch_updated_at();

-- Role checks. SECURITY DEFINER so they can read members without recursing
-- through members' own RLS policies.
create or replace function public.role_rank(r public.member_role)
returns int language sql immutable as $$
  select case r when 'member' then 0 when 'staff' then 1 when 'admin' then 2 when 'owner' then 3 end
$$;

create or replace function public.has_role(min_role public.member_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.members m
    where m.id = auth.uid()
      and m.deactivated_at is null
      and public.role_rank(m.role) >= public.role_rank(min_role)
  )
$$;

create or replace function public.is_active_member()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members where id = auth.uid() and deactivated_at is null)
$$;

-- Invite-only: a member row is created when staff invite someone (see the
-- invite-member edge function, which passes name/invited_by as user metadata).
create or replace function public.handle_new_auth_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.members (id, email, name, invited_by)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'name', ''),
    nullif(new.raw_user_meta_data ->> 'invited_by', '')::uuid
  )
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- Members may edit their own name and phone, nothing else.
create or replace function public.guard_member_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.is_trusted_caller() then return new; end if;
  if public.has_role('admin') then
    -- Only the owner can create or remove admins/owners.
    if (new.role <> old.role) and (public.role_rank(new.role) >= 2 or public.role_rank(old.role) >= 2)
       and not public.has_role('owner') then
      raise exception 'Only the owner can change admin roles';
    end if;
    return new;
  end if;
  if new.role <> old.role or new.membership <> old.membership or new.email <> old.email
     or new.invited_by is distinct from old.invited_by
     or new.deactivated_at is distinct from old.deactivated_at then
    raise exception 'Not allowed';
  end if;
  return new;
end $$;
create trigger members_guard before update on public.members
  for each row execute function public.guard_member_update();

-- ---------------------------------------------------------------------------
-- watches
-- ---------------------------------------------------------------------------

create table public.watches (
  id              uuid primary key default gen_random_uuid(),
  member_id       uuid not null references public.members (id) on delete cascade,
  brand           text not null,
  model           text not null default '',
  reference       text not null default '',
  has_serial      boolean not null default false,   -- the serial itself lives in watch_serials
  purchase_date   date,
  price_paid      numeric(12, 2),                   -- optional
  purchased_at_simmons boolean not null default false,
  winder_slot     int,
  notes           text not null default '',
  created_by      uuid references public.members (id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index watches_member_idx on public.watches (member_id);
create unique index watches_slot_key on public.watches (member_id, winder_slot) where winder_slot is not null;
create trigger watches_touch before update on public.watches
  for each row execute function public.touch_updated_at();

-- Encrypted serials. No RLS policies: only the SECURITY DEFINER functions below
-- can read or write this table.
create table public.watch_serials (
  watch_id   uuid primary key references public.watches (id) on delete cascade,
  ciphertext bytea not null,
  updated_at timestamptz not null default now()
);

create table public.serial_access_log (
  id         bigint generated always as identity primary key,
  watch_id   uuid not null references public.watches (id) on delete cascade,
  member_id  uuid not null references public.members (id) on delete cascade,  -- the watch owner
  viewed_by  uuid not null references public.members (id) on delete cascade,  -- the staff user
  viewed_at  timestamptz not null default now()
);
create index serial_access_log_watch_idx on public.serial_access_log (watch_id);

-- The encryption key is a Supabase Vault secret named 'serial_key'.
-- Create it once in the SQL editor:  select vault.create_secret('<long random string>', 'serial_key');
create or replace function private.serial_key()
returns text language sql stable security definer set search_path = '' as $$
  select decrypted_secret from vault.decrypted_secrets where name = 'serial_key' limit 1
$$;
revoke all on function private.serial_key() from public, anon, authenticated;

-- has_serial and created_by are set by the server, never by the client.
create or replace function public.guard_watch_write()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.is_trusted_caller() then return new; end if;
  if tg_op = 'INSERT' then
    new.has_serial := false;
    new.created_by := auth.uid();
  else
    new.created_by := old.created_by;
    if new.has_serial is distinct from old.has_serial
       and coalesce(current_setting('app.serial_write', true), '') <> 'on' then
      new.has_serial := old.has_serial;
    end if;
    if new.member_id <> old.member_id and not public.has_role('admin') then
      raise exception 'Not allowed';
    end if;
  end if;
  return new;
end $$;
create trigger watches_guard before insert or update on public.watches
  for each row execute function public.guard_watch_write();

create or replace function public.can_edit_watch(p_watch uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.watches w
    where w.id = p_watch
      and ((w.member_id = auth.uid() and public.is_active_member()) or public.has_role('admin'))
  )
$$;

create or replace function public.set_watch_serial(p_watch uuid, p_serial text)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare k text := private.serial_key();
begin
  if not public.can_edit_watch(p_watch) then raise exception 'Not allowed'; end if;
  if k is null then raise exception 'serial_key is not configured'; end if;
  perform set_config('app.serial_write', 'on', true);
  if p_serial is null or btrim(p_serial) = '' then
    delete from public.watch_serials where watch_id = p_watch;
    update public.watches set has_serial = false where id = p_watch;
  else
    insert into public.watch_serials (watch_id, ciphertext)
    values (p_watch, pgp_sym_encrypt(btrim(p_serial), k))
    on conflict (watch_id) do update set ciphertext = excluded.ciphertext, updated_at = now();
    update public.watches set has_serial = true where id = p_watch;
  end if;
  perform set_config('app.serial_write', 'off', true);
end $$;

-- Owners see their own serial. Staff can see any serial, and each view is logged.
create or replace function public.reveal_watch_serial(p_watch uuid)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare
  v_owner uuid;
  v_cipher bytea;
begin
  select member_id into v_owner from public.watches where id = p_watch;
  if v_owner is null then raise exception 'Not found'; end if;
  if v_owner = auth.uid() and public.is_active_member() then
    null;
  elsif public.has_role('staff') then
    insert into public.serial_access_log (watch_id, member_id, viewed_by) values (p_watch, v_owner, auth.uid());
  else
    raise exception 'Not allowed';
  end if;
  select ciphertext into v_cipher from public.watch_serials where watch_id = p_watch;
  if v_cipher is null then return null; end if;
  return pgp_sym_decrypt(v_cipher, private.serial_key());
end $$;

-- ---------------------------------------------------------------------------
-- photos, documents, service log, wishlist
-- ---------------------------------------------------------------------------

create table public.watch_photos (
  id           uuid primary key default gen_random_uuid(),
  watch_id     uuid not null references public.watches (id) on delete cascade,
  storage_path text not null,                         -- in the private 'vault' bucket
  crop         jsonb not null default '{"cx":0.5,"cy":0.5,"r":0.5}',  -- dial circle, as fractions of the image
  is_primary   boolean not null default false,
  created_at   timestamptz not null default now()
);
create index watch_photos_watch_idx on public.watch_photos (watch_id);
create unique index watch_photos_primary_key on public.watch_photos (watch_id) where is_primary;

create table public.watch_documents (
  id           uuid primary key default gen_random_uuid(),
  watch_id     uuid not null references public.watches (id) on delete cascade,
  type         public.document_type not null,
  title        text not null default '',
  storage_path text,
  warranty_expires_on date,
  created_at   timestamptz not null default now()
);
create index watch_documents_watch_idx on public.watch_documents (watch_id);

create table public.service_events (
  id              uuid primary key default gen_random_uuid(),
  watch_id        uuid not null references public.watches (id) on delete cascade,
  service_date    date not null,
  type            public.service_type not null,
  done_by_simmons boolean not null default false,
  notes           text not null default '',
  created_by      uuid references public.members (id) on delete set null,
  created_at      timestamptz not null default now()
);
create index service_events_watch_idx on public.service_events (watch_id);

create table public.wishlist_items (
  id         uuid primary key default gen_random_uuid(),
  member_id  uuid not null references public.members (id) on delete cascade,
  brand      text not null,
  model      text not null default '',
  reference  text not null default '',
  notes      text not null default '',
  created_at timestamptz not null default now()
);
create index wishlist_items_member_idx on public.wishlist_items (member_id);

-- ---------------------------------------------------------------------------
-- requests (valuations and trade-ins)
-- ---------------------------------------------------------------------------

create table public.requests (
  id            uuid primary key default gen_random_uuid(),
  member_id     uuid not null references public.members (id) on delete cascade,
  watch_id      uuid not null references public.watches (id) on delete cascade,
  type          public.request_type not null,
  condition     text not null default '',
  has_box       boolean,
  has_papers    boolean,
  member_note   text not null default '',
  status        public.request_status not null default 'sent',
  staff_reply   text,
  estimate_low  numeric(12, 2),
  estimate_high numeric(12, 2),
  answered_by   uuid references public.members (id) on delete set null,
  answered_at   timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint estimate_range check (estimate_low is null or estimate_high is null or estimate_low <= estimate_high)
);
create index requests_member_idx on public.requests (member_id);
create index requests_open_idx on public.requests (status, created_at) where status in ('sent', 'in_review');
create trigger requests_touch before update on public.requests
  for each row execute function public.touch_updated_at();

-- Members can only create a request in 'sent' state and may only close their own.
create or replace function public.guard_request_write()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.is_trusted_caller() then return new; end if;
  if public.has_role('staff') then
    if new.status = 'answered' and old.status is distinct from 'answered' then
      new.answered_by := auth.uid();
      new.answered_at := now();
    end if;
    return new;
  end if;
  if tg_op = 'INSERT' then
    if new.member_id <> auth.uid() then raise exception 'Not allowed'; end if;
    if not exists (select 1 from public.watches where id = new.watch_id and member_id = auth.uid()) then
      raise exception 'Not your watch';
    end if;
    new.status := 'sent';
    new.staff_reply := null; new.estimate_low := null; new.estimate_high := null;
    new.answered_by := null; new.answered_at := null;
    return new;
  end if;
  -- UPDATE by a member: only allow closing.
  if new.status <> 'closed' or row(new.type, new.watch_id, new.condition, new.has_box, new.has_papers, new.member_note,
       new.staff_reply, new.estimate_low, new.estimate_high, new.answered_by, new.answered_at)
     is distinct from row(old.type, old.watch_id, old.condition, old.has_box, old.has_papers, old.member_note,
       old.staff_reply, old.estimate_low, old.estimate_high, old.answered_by, old.answered_at) then
    raise exception 'Not allowed';
  end if;
  return new;
end $$;
create trigger requests_guard before insert or update on public.requests
  for each row execute function public.guard_request_write();

-- Latest Simmons estimate per watch (from answered valuation requests).
create view public.watch_latest_estimate with (security_invoker = true) as
select distinct on (watch_id)
  watch_id, estimate_low, estimate_high, answered_at
from public.requests
where type = 'valuation' and status in ('answered', 'closed') and answered_at is not null
  and (estimate_low is not null or estimate_high is not null)
order by watch_id, answered_at desc;

-- ---------------------------------------------------------------------------
-- reservations and RSVPs
-- ---------------------------------------------------------------------------

create table public.reservations (
  id               uuid primary key default gen_random_uuid(),
  member_id        uuid not null references public.members (id) on delete cascade,
  wc_product_id    bigint not null,
  product_name     text not null default '',   -- snapshot so the queue reads well
  preferred_date   date not null,
  preferred_window public.reservation_window not null,
  member_note      text not null default '',
  status           public.reservation_status not null default 'requested',
  suggested_date   date,
  suggested_window public.reservation_window,
  staff_note       text,
  handled_by       uuid references public.members (id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index reservations_member_idx on public.reservations (member_id);
create index reservations_open_idx on public.reservations (status, preferred_date) where status in ('requested', 'new_time_suggested');
create trigger reservations_touch before update on public.reservations
  for each row execute function public.touch_updated_at();

create or replace function public.guard_reservation_write()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.is_trusted_caller() then return new; end if;
  if public.has_role('staff') then
    if tg_op = 'UPDATE' and new.status <> old.status then new.handled_by := auth.uid(); end if;
    return new;
  end if;
  if tg_op = 'INSERT' then
    if new.member_id <> auth.uid() then raise exception 'Not allowed'; end if;
    new.status := 'requested';
    new.suggested_date := null; new.suggested_window := null; new.staff_note := null; new.handled_by := null;
    return new;
  end if;
  -- A member may cancel, or accept a suggested time.
  if new.status = 'cancelled' then return new; end if;
  if old.status = 'new_time_suggested' and new.status = 'confirmed'
     and new.preferred_date = old.suggested_date and new.preferred_window = old.suggested_window then
    return new;
  end if;
  raise exception 'Not allowed';
end $$;
create trigger reservations_guard before insert or update on public.reservations
  for each row execute function public.guard_reservation_write();

create table public.event_rsvps (
  id          uuid primary key default gen_random_uuid(),
  member_id   uuid not null references public.members (id) on delete cascade,
  wp_event_id bigint not null,
  event_title text not null default '',
  event_start timestamptz,
  guests      int not null default 0 check (guests between 0 and 10),
  status      public.rsvp_status not null default 'going',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (member_id, wp_event_id)
);
create trigger event_rsvps_touch before update on public.event_rsvps
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------

alter table public.members           enable row level security;
alter table public.watches           enable row level security;
alter table public.watch_serials     enable row level security;
alter table public.serial_access_log enable row level security;
alter table public.watch_photos      enable row level security;
alter table public.watch_documents   enable row level security;
alter table public.service_events    enable row level security;
alter table public.wishlist_items    enable row level security;
alter table public.requests          enable row level security;
alter table public.reservations      enable row level security;
alter table public.event_rsvps       enable row level security;

-- members
create policy members_read on public.members for select to authenticated
  using (id = auth.uid() or public.has_role('staff'));
create policy members_update on public.members for update to authenticated
  using (id = auth.uid() or public.has_role('admin'))
  with check (id = auth.uid() or public.has_role('admin'));
-- Inserts happen through the auth trigger; deletes through the delete-account function.

-- watches: owner has full access; staff read; admins write (to add watches for members).
create policy watches_read on public.watches for select to authenticated
  using ((member_id = auth.uid() and public.is_active_member()) or public.has_role('staff'));
create policy watches_insert on public.watches for insert to authenticated
  with check ((member_id = auth.uid() and public.is_active_member()) or public.has_role('admin'));
create policy watches_update on public.watches for update to authenticated
  using ((member_id = auth.uid() and public.is_active_member()) or public.has_role('admin'))
  with check ((member_id = auth.uid() and public.is_active_member()) or public.has_role('admin'));
create policy watches_delete on public.watches for delete to authenticated
  using ((member_id = auth.uid() and public.is_active_member()) or public.has_role('admin'));

-- serial access log: owners can see who viewed their serial; admins see all.
create policy serial_log_read on public.serial_access_log for select to authenticated
  using (member_id = auth.uid() or public.has_role('admin'));

-- Child tables of a watch share one rule: readable by whoever can read the
-- watch, writable by whoever can edit it.
create or replace function public.can_read_watch(p_watch uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.watches w
    where w.id = p_watch
      and ((w.member_id = auth.uid() and public.is_active_member()) or public.has_role('staff'))
  )
$$;

create policy photos_read  on public.watch_photos for select to authenticated using (public.can_read_watch(watch_id));
create policy photos_write on public.watch_photos for all    to authenticated
  using (public.can_edit_watch(watch_id)) with check (public.can_edit_watch(watch_id));

create policy docs_read  on public.watch_documents for select to authenticated using (public.can_read_watch(watch_id));
create policy docs_write on public.watch_documents for all    to authenticated
  using (public.can_edit_watch(watch_id)) with check (public.can_edit_watch(watch_id));

-- Service log: members or any staff can add entries.
create policy service_read on public.service_events for select to authenticated using (public.can_read_watch(watch_id));
create policy service_insert on public.service_events for insert to authenticated
  with check (public.can_edit_watch(watch_id) or public.has_role('staff'));
create policy service_update on public.service_events for update to authenticated
  using (public.can_edit_watch(watch_id) or public.has_role('staff'))
  with check (public.can_edit_watch(watch_id) or public.has_role('staff'));
create policy service_delete on public.service_events for delete to authenticated
  using (public.can_edit_watch(watch_id) or public.has_role('staff'));

-- wishlist: owner full access, staff read (for the demand list).
create policy wishlist_read on public.wishlist_items for select to authenticated
  using ((member_id = auth.uid() and public.is_active_member()) or public.has_role('staff'));
create policy wishlist_write on public.wishlist_items for all to authenticated
  using (member_id = auth.uid() and public.is_active_member())
  with check (member_id = auth.uid() and public.is_active_member());

-- requests / reservations: owner reads and creates; staff read and update.
-- Field-level rules are enforced by the guard triggers above.
create policy requests_read on public.requests for select to authenticated
  using (member_id = auth.uid() or public.has_role('staff'));
create policy requests_insert on public.requests for insert to authenticated
  with check (member_id = auth.uid() and public.is_active_member());
create policy requests_update on public.requests for update to authenticated
  using (member_id = auth.uid() or public.has_role('staff'))
  with check (member_id = auth.uid() or public.has_role('staff'));

create policy reservations_read on public.reservations for select to authenticated
  using (member_id = auth.uid() or public.has_role('staff'));
create policy reservations_insert on public.reservations for insert to authenticated
  with check (member_id = auth.uid() and public.is_active_member());
create policy reservations_update on public.reservations for update to authenticated
  using (member_id = auth.uid() or public.has_role('staff'))
  with check (member_id = auth.uid() or public.has_role('staff'));

create policy rsvps_read on public.event_rsvps for select to authenticated
  using (member_id = auth.uid() or public.has_role('staff'));
create policy rsvps_write on public.event_rsvps for all to authenticated
  using (member_id = auth.uid() and public.is_active_member())
  with check (member_id = auth.uid() and public.is_active_member());

-- Nothing is readable without signing in.
revoke all on all tables in schema public from anon;

-- ---------------------------------------------------------------------------
-- Staff views
-- ---------------------------------------------------------------------------

-- Combined wishlist demand, for buying decisions.
create view public.wishlist_demand with (security_invoker = true) as
select
  initcap(btrim(brand))       as brand,
  btrim(model)                as model,
  upper(btrim(reference))     as reference,
  count(distinct member_id)   as members
from public.wishlist_items
group by 1, 2, 3
order by members desc, brand, model;

-- ---------------------------------------------------------------------------
-- Private storage for photos and documents
-- Paths are  <member_id>/<watch_id>/<file>
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('vault', 'vault', false, 15 * 1024 * 1024,
        array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

create policy vault_read on storage.objects for select to authenticated
  using (bucket_id = 'vault' and (
    ((storage.foldername(name))[1] = auth.uid()::text and public.is_active_member())
    or public.has_role('staff')));
create policy vault_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'vault' and (
    ((storage.foldername(name))[1] = auth.uid()::text and public.is_active_member())
    or public.has_role('admin')));
create policy vault_update on storage.objects for update to authenticated
  using (bucket_id = 'vault' and (
    ((storage.foldername(name))[1] = auth.uid()::text and public.is_active_member())
    or public.has_role('admin')));
create policy vault_delete on storage.objects for delete to authenticated
  using (bucket_id = 'vault' and (
    ((storage.foldername(name))[1] = auth.uid()::text and public.is_active_member())
    or public.has_role('admin')));
