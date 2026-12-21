-- One-time safe upgrade for legacy Hall Management System databases.
-- Keeps existing halls/bookings rows and adds the current HallPro schema.
-- Run once in Supabase Dashboard -> SQL Editor as the postgres role.

-- ---------------------------------------------------------------------------
-- 1. Profiles (business settings + team fields)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  business_name text not null default 'HallPro',
  contact_number text not null default '',
  address text not null default '',
  currency text not null default 'PKR',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  email text not null default '',
  full_name text not null default '',
  role text not null default 'admin' check (role in ('admin', 'manager', 'staff')),
  is_active boolean not null default true
);

alter table public.profiles
  add column if not exists business_name text not null default 'HallPro',
  add column if not exists contact_number text not null default '',
  add column if not exists address text not null default '',
  add column if not exists currency text not null default 'PKR',
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now(),
  add column if not exists email text not null default '',
  add column if not exists full_name text not null default '',
  add column if not exists role text not null default 'admin' check (role in ('admin', 'manager', 'staff')),
  add column if not exists is_active boolean not null default true;

-- ---------------------------------------------------------------------------
-- 2. Halls (upgrade legacy halls: price_per_hour -> price_per_day, owner, etc.)
-- ---------------------------------------------------------------------------
create table if not exists public.halls (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  capacity integer not null default 0 check (capacity >= 0),
  location text not null default '',
  price_per_day numeric(12, 2) not null default 0 check (price_per_day >= 0),
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.halls
  add column if not exists user_id uuid references auth.users (id) on delete cascade,
  add column if not exists capacity integer not null default 0,
  add column if not exists location text not null default '',
  add column if not exists price_per_day numeric(12, 2) not null default 0,
  add column if not exists description text,
  add column if not exists is_active boolean not null default true,
  add column if not exists created_at timestamptz not null default now();

-- Carry legacy hourly price into the new per-day price column.
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'halls' and column_name = 'price_per_hour'
  ) then
    execute 'update public.halls set price_per_day = price_per_hour where price_per_day = 0 and price_per_hour is not null';
  end if;
end $$;

-- Assign existing rows to the admin login account so they remain visible/manageable.
update public.halls
set user_id = coalesce(
  (select id from auth.users where email = 'admin@hallpro.pk' limit 1),
  (select id from auth.users order by created_at asc limit 1)
)
where user_id is null;

alter table public.halls
  alter column user_id set default auth.uid(),
  alter column user_id set not null,
  alter column price_per_day set default 0;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'halls_user_id_fkey') then
    alter table public.halls
      add constraint halls_user_id_fkey foreign key (user_id) references auth.users (id) on delete cascade;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 3. Customers (missing on legacy database)
-- ---------------------------------------------------------------------------
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  full_name text not null,
  phone text,
  email text,
  address text,
  notes text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 4. Bookings (upgrade legacy columns, keep all existing bookings)
-- ---------------------------------------------------------------------------
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'bookings' and column_name = 'booking_date'
  ) and not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'bookings' and column_name = 'event_date'
  ) then
    execute 'alter table public.bookings rename column booking_date to event_date';
  end if;
end $$;

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  hall_id uuid not null references public.halls (id) on delete cascade,
  customer_name text not null,
  customer_phone text not null default '',
  event_type text not null default 'Wedding',
  event_date date not null,
  start_time time not null,
  end_time time not null,
  status text not null default 'Pending',
  total_amount numeric(12, 2) not null default 0 check (total_amount >= 0),
  advance_amount numeric(12, 2) not null default 0 check (advance_amount >= 0),
  notes text,
  created_at timestamptz not null default now()
);

alter table public.bookings
  add column if not exists user_id uuid references auth.users (id) on delete cascade,
  add column if not exists customer_name text,
  add column if not exists customer_phone text,
  add column if not exists event_type text not null default 'Wedding',
  add column if not exists event_date date,
  add column if not exists start_time time not null default '09:00',
  add column if not exists end_time time not null default '10:00',
  add column if not exists status text not null default 'Pending',
  add column if not exists total_amount numeric(12, 2) not null default 0,
  add column if not exists advance_amount numeric(12, 2) not null default 0,
  add column if not exists notes text,
  add column if not exists created_at timestamptz not null default now();

update public.bookings
set customer_name = coalesce(nullif(btrim(customer_name), ''), 'Customer');

update public.bookings
set customer_phone = coalesce(customer_phone, '');

update public.bookings
set event_type = coalesce(nullif(event_type, ''), 'Wedding');

update public.bookings
set event_date = coalesce(event_date, current_date);

update public.bookings
set advance_amount = coalesce(advance_amount, 0);

update public.bookings
set status = case lower(coalesce(status, 'pending'))
  when 'confirmed' then 'Confirmed'
  when 'cancelled' then 'Cancelled'
  when 'booked' then 'Booked'
  when 'pending' then 'Pending'
  else initcap(lower(coalesce(status, 'Pending')))
end;

update public.bookings
set user_id = coalesce(
  (select id from auth.users where email = 'admin@hallpro.pk' limit 1),
  (select id from auth.users order by created_at asc limit 1)
)
where user_id is null;

alter table public.bookings
  alter column user_id set default auth.uid(),
  alter column user_id set not null,
  alter column customer_name set not null,
  alter column customer_phone set default '',
  alter column customer_phone set not null,
  alter column event_type set default 'Wedding',
  alter column event_type set not null,
  alter column event_date set not null,
  alter column status set default 'Pending',
  alter column status set not null;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'bookings_user_id_fkey') then
    alter table public.bookings
      add constraint bookings_user_id_fkey foreign key (user_id) references auth.users (id) on delete cascade;
  end if;
end $$;

-- Standalone booking customers: no link to the customers table.
alter table public.bookings drop constraint if exists bookings_customer_id_fkey;
drop index if exists public.bookings_customer_id_idx;
alter table public.bookings drop column if exists customer_id;

-- ---------------------------------------------------------------------------
-- 5. Payments (missing on legacy database)
-- ---------------------------------------------------------------------------
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  booking_id uuid not null references public.bookings (id) on delete cascade,
  amount numeric(12, 2) not null default 0 check (amount >= 0),
  payment_date date not null default current_date,
  method text not null default 'Cash',
  notes text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 6. Pricing rules (missing on legacy database)
-- ---------------------------------------------------------------------------
create table if not exists public.pricing_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  hall_id uuid not null references public.halls (id) on delete cascade,
  day_type text not null check (day_type in ('weekday', 'weekend', 'peak')),
  date_range_start date,
  date_range_end date,
  price numeric(12, 2) not null default 0 check (price >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint pricing_rules_range_pair check ((date_range_start is null) = (date_range_end is null)),
  constraint pricing_rules_range_order check (date_range_end is null or date_range_end >= date_range_start),
  constraint pricing_rules_peak_range_required check (
    day_type <> 'peak' or (date_range_start is not null and date_range_end is not null)
  )
);

-- ---------------------------------------------------------------------------
-- 7. Indexes
-- ---------------------------------------------------------------------------
create index if not exists halls_user_id_idx on public.halls (user_id);
create index if not exists customers_user_id_idx on public.customers (user_id);
create index if not exists bookings_user_id_idx on public.bookings (user_id);
create index if not exists bookings_hall_id_idx on public.bookings (hall_id);
create index if not exists bookings_event_date_idx on public.bookings (event_date);
create index if not exists bookings_status_idx on public.bookings (status);
create index if not exists bookings_created_at_idx on public.bookings (created_at);
create index if not exists bookings_event_date_status_idx on public.bookings (event_date, status);
create index if not exists payments_user_id_idx on public.payments (user_id);
create index if not exists payments_booking_id_idx on public.payments (booking_id);
create index if not exists pricing_rules_user_id_idx on public.pricing_rules (user_id);
create index if not exists pricing_rules_hall_id_idx on public.pricing_rules (hall_id);
create index if not exists pricing_rules_active_idx on public.pricing_rules (hall_id, is_active);

create unique index if not exists pricing_rules_one_weekend_per_hall
  on public.pricing_rules (hall_id)
  where day_type = 'weekend' and date_range_start is null and date_range_end is null;

create unique index if not exists pricing_rules_one_weekday_per_hall
  on public.pricing_rules (hall_id)
  where day_type = 'weekday' and date_range_start is null and date_range_end is null;

-- ---------------------------------------------------------------------------
-- 8. Functions, triggers, and backfill profiles for existing auth users
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role, is_active)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    'staff',
    true
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

insert into public.profiles (id, email, full_name, role, is_active)
select
  u.id,
  coalesce(u.email, ''),
  coalesce(
    nullif(u.raw_user_meta_data ->> 'full_name', ''),
    split_part(coalesce(u.email, ''), '@', 1)
  ),
  'admin',
  true
from auth.users u
on conflict (id) do update
set
  email = coalesce(nullif(public.profiles.email, ''), excluded.email),
  full_name = case
    when public.profiles.full_name = '' then excluded.full_name
    else public.profiles.full_name
  end,
  role = case
    when public.profiles.email = 'admin@hallpro.pk' or excluded.email = 'admin@hallpro.pk' then 'admin'
    else public.profiles.role
  end,
  is_active = true;

create or replace function public.current_profile_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid() and is_active = true
$$;

create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and is_active = true
  )
$$;

revoke all on function public.current_profile_role() from public;
revoke all on function public.is_active_user() from public;
grant execute on function public.current_profile_role() to authenticated;
grant execute on function public.is_active_user() to authenticated;

create or replace function public.protect_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and public.current_profile_role() is distinct from 'admin' then
    if new.role is distinct from old.role
      or new.is_active is distinct from old.is_active
      or new.email is distinct from old.email
      or new.full_name is distinct from old.full_name then
      raise exception 'Only admins can change user role, status, email or name';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile_fields on public.profiles;
create trigger protect_profile_fields
  before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- ---------------------------------------------------------------------------
-- 9. Row Level Security and role-aware policies
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.halls enable row level security;
alter table public.customers enable row level security;
alter table public.bookings enable row level security;
alter table public.payments enable row level security;
alter table public.pricing_rules enable row level security;

-- Remove older policies that conflict with the current team model.
drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "profiles_insert_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;
drop policy if exists "halls_all_own" on public.halls;
drop policy if exists "customers_all_own" on public.customers;
drop policy if exists "bookings_all_own" on public.bookings;
drop policy if exists "payments_all_own" on public.payments;
drop policy if exists "pricing_rules_all_own" on public.pricing_rules;

drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.current_profile_role() = 'admin');

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check (id = auth.uid() and role = 'staff' and is_active = true);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = auth.uid() and public.is_active_user())
  with check (id = auth.uid());

drop policy if exists "profiles_update_admin" on public.profiles;
create policy "profiles_update_admin" on public.profiles
  for update to authenticated
  using (public.current_profile_role() = 'admin')
  with check (public.current_profile_role() = 'admin');

drop policy if exists "halls_select_active" on public.halls;
create policy "halls_select_active" on public.halls
  for select to authenticated
  using (public.is_active_user());

drop policy if exists "halls_admin_write" on public.halls;
create policy "halls_admin_write" on public.halls
  for all to authenticated
  using (public.current_profile_role() = 'admin')
  with check (public.current_profile_role() = 'admin');

drop policy if exists "customers_select_active" on public.customers;
create policy "customers_select_active" on public.customers
  for select to authenticated
  using (public.is_active_user());

drop policy if exists "customers_manager_write" on public.customers;
create policy "customers_manager_write" on public.customers
  for all to authenticated
  using (public.current_profile_role() in ('admin', 'manager'))
  with check (public.current_profile_role() in ('admin', 'manager'));

drop policy if exists "bookings_select_active" on public.bookings;
create policy "bookings_select_active" on public.bookings
  for select to authenticated
  using (public.is_active_user());

drop policy if exists "bookings_manager_write" on public.bookings;
create policy "bookings_manager_write" on public.bookings
  for all to authenticated
  using (public.current_profile_role() in ('admin', 'manager'))
  with check (public.current_profile_role() in ('admin', 'manager'));

drop policy if exists "payments_select_manager_admin" on public.payments;
create policy "payments_select_manager_admin" on public.payments
  for select to authenticated
  using (public.current_profile_role() in ('admin', 'manager'));

drop policy if exists "payments_manager_admin_write" on public.payments;
create policy "payments_manager_admin_write" on public.payments
  for all to authenticated
  using (public.current_profile_role() in ('admin', 'manager'))
  with check (public.current_profile_role() in ('admin', 'manager'));

drop policy if exists "pricing_rules_select_manager_admin" on public.pricing_rules;
create policy "pricing_rules_select_manager_admin" on public.pricing_rules
  for select to authenticated
  using (public.current_profile_role() in ('admin', 'manager'));

drop policy if exists "pricing_rules_admin_write" on public.pricing_rules;
create policy "pricing_rules_admin_write" on public.pricing_rules
  for all to authenticated
  using (public.current_profile_role() = 'admin')
  with check (public.current_profile_role() = 'admin');

-- ---------------------------------------------------------------------------
-- 10. Grants and Realtime
-- ---------------------------------------------------------------------------
grant usage on schema public to authenticated;
grant select, insert, update, delete on
  public.profiles,
  public.halls,
  public.customers,
  public.bookings,
  public.payments,
  public.pricing_rules
to authenticated;

grant all on
  public.profiles,
  public.halls,
  public.customers,
  public.bookings,
  public.payments,
  public.pricing_rules
to service_role;

do $$
declare
  t text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['profiles', 'halls', 'customers', 'bookings', 'payments', 'pricing_rules'] loop
      if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
      ) then
        execute format('alter publication supabase_realtime add table public.%I', t);
      end if;
    end loop;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 11. Reset demo data RPC (current standalone booking-customer shape)
-- ---------------------------------------------------------------------------
create or replace function public.reset_demo_data()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  h1 uuid := gen_random_uuid();
  h2 uuid := gen_random_uuid();
  h3 uuid := gen_random_uuid();
  h4 uuid := gen_random_uuid();
  c1 uuid := gen_random_uuid();
  c2 uuid := gen_random_uuid();
  c3 uuid := gen_random_uuid();
  c4 uuid := gen_random_uuid();
  c5 uuid := gen_random_uuid();
  c6 uuid := gen_random_uuid();
  bk1 uuid := gen_random_uuid();
  bk2 uuid := gen_random_uuid();
  bk3 uuid := gen_random_uuid();
  bk4 uuid := gen_random_uuid();
  bk5 uuid := gen_random_uuid();
  bk6 uuid := gen_random_uuid();
  bk7 uuid := gen_random_uuid();
  bk8 uuid := gen_random_uuid();
  bk9 uuid := gen_random_uuid();
  bk10 uuid := gen_random_uuid();
  bk11 uuid := gen_random_uuid();
  bk12 uuid := gen_random_uuid();
  bk13 uuid := gen_random_uuid();
  bk14 uuid := gen_random_uuid();
  bk15 uuid := gen_random_uuid();
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  delete from public.payments where user_id = v_uid;
  delete from public.bookings where user_id = v_uid;
  delete from public.customers where user_id = v_uid;
  delete from public.halls where user_id = v_uid;

  insert into public.halls (id, user_id, name, capacity, location, price_per_day, description, is_active) values
    (h1, v_uid, 'Grand Ballroom', 500, 'Ground Floor, Main Wing', 120000, 'Our largest hall, ideal for grand weddings and receptions.', true),
    (h2, v_uid, 'Royal Hall', 300, 'First Floor, East Wing', 80000, 'Elegant hall with chandelier lighting for engagements and mehndi.', true),
    (h3, v_uid, 'Garden Marquee', 250, 'Outdoor Lawn', 60000, 'Open-air marquee for daytime events and conferences.', true),
    (h4, v_uid, 'Crystal Hall', 150, 'Second Floor, West Wing', 45000, 'Compact hall suited for meetings, birthdays and small gatherings.', true);

  insert into public.customers (id, user_id, full_name, phone, email, address, notes, created_at) values
    (c1, v_uid, 'Ayesha Khan', '+92 300 1234567', 'ayesha.khan@example.com', 'Model Town, Lahore', 'Prefers evening slot.', '2026-10-01T10:00:00Z'),
    (c2, v_uid, 'Imran Ali', '+92 321 9876543', 'imran.ali@example.com', 'Gulberg III, Lahore', null, '2026-10-03T11:30:00Z'),
    (c3, v_uid, 'Sara Ahmed', '+92 333 4567890', 'sara.ahmed@example.com', 'DHA Phase 5, Lahore', 'Birthday decor required.', '2026-10-08T09:15:00Z'),
    (c4, v_uid, 'Hassan Raza', '+92 345 1122334', 'hassan.raza@example.com', 'Johar Town, Lahore', 'Corporate client.', '2026-10-12T14:45:00Z'),
    (c5, v_uid, 'Fatima Noor', '+92 302 5566778', 'fatima.noor@example.com', 'Bahria Town, Lahore', null, '2026-10-15T16:20:00Z'),
    (c6, v_uid, 'Bilal Sheikh', '+92 311 9988776', 'bilal.sheikh@example.com', 'Cantt, Lahore', 'Repeat customer.', '2026-10-20T12:00:00Z');

  insert into public.bookings (id, user_id, hall_id, customer_name, customer_phone, event_type, event_date, start_time, end_time, status, total_amount, advance_amount, notes, created_at) values
    (bk1, v_uid, h4, 'Fatima Noor', '+92 302 5566778', 'Wedding', '2026-11-04', '18:00', '23:00', 'Confirmed', 45000, 15000, 'Small family wedding.', '2026-10-21T10:00:00Z'),
    (bk2, v_uid, h2, 'Bilal Sheikh', '+92 311 9988776', 'Meeting', '2026-11-10', '10:00', '13:00', 'Pending', 80000, 0, 'Corporate meeting.', '2026-10-22T11:00:00Z'),
    (bk3, v_uid, h1, 'Sara Ahmed', '+92 333 4567890', 'Engagement', '2026-11-13', '19:00', '23:30', 'Confirmed', 120000, 40000, null, '2026-10-23T09:30:00Z'),
    (bk4, v_uid, h4, 'Sara Ahmed', '+92 333 4567890', 'Birthday', '2026-11-14', '17:00', '21:00', 'Confirmed', 45000, 20000, 'Kids birthday party.', '2026-10-23T10:30:00Z'),
    (bk5, v_uid, h3, 'Hassan Raza', '+92 345 1122334', 'Conference', '2026-11-15', '09:00', '17:00', 'Confirmed', 60000, 30000, 'Annual tech conference.', '2026-10-24T08:00:00Z'),
    (bk6, v_uid, h1, 'Ayesha Khan', '+92 300 1234567', 'Wedding', '2026-11-19', '18:00', '23:00', 'Booked', 50000, 20000, 'Wedding ceremony.', '2026-10-25T13:00:00Z'),
    (bk7, v_uid, h2, 'Imran Ali', '+92 321 9876543', 'Wedding', '2026-11-22', '19:00', '23:00', 'Cancelled', 80000, 10000, 'Mehndi + wedding events.', '2026-10-26T15:00:00Z'),
    (bk8, v_uid, h4, 'Sara Ahmed', '+92 333 4567890', 'Birthday', '2026-11-25', '16:00', '20:00', 'Pending', 45000, 0, 'Birthday party.', '2026-10-27T10:00:00Z'),
    (bk9, v_uid, h3, 'Hassan Raza', '+92 345 1122334', 'Conference', '2026-11-28', '10:00', '16:00', 'Confirmed', 60000, 25000, null, '2026-10-28T11:00:00Z'),
    (bk10, v_uid, h1, 'Fatima Noor', '+92 302 5566778', 'Reception', '2026-11-08', '19:00', '23:30', 'Confirmed', 120000, 50000, 'Walima reception.', '2026-10-29T12:00:00Z'),
    (bk11, v_uid, h2, 'Bilal Sheikh', '+92 311 9988776', 'Mehndi', '2026-11-07', '18:00', '22:00', 'Pending', 80000, 15000, null, '2026-10-30T09:00:00Z'),
    (bk12, v_uid, h3, 'Ayesha Khan', '+92 300 1234567', 'Wedding', '2026-11-22', '18:00', '23:00', 'Confirmed', 60000, 20000, 'Garden wedding.', '2026-10-31T10:00:00Z'),
    (bk13, v_uid, h4, 'Imran Ali', '+92 321 9876543', 'Meeting', '2026-11-17', '11:00', '13:00', 'Cancelled', 45000, 0, null, '2026-11-01T10:00:00Z'),
    (bk14, v_uid, h1, 'Hassan Raza', '+92 345 1122334', 'Wedding', '2026-11-29', '18:00', '23:00', 'Confirmed', 120000, 60000, 'Grand wedding.', '2026-11-02T10:00:00Z'),
    (bk15, v_uid, h2, 'Sara Ahmed', '+92 333 4567890', 'Birthday', '2026-11-20', '17:00', '21:00', 'Pending', 80000, 5000, null, '2026-11-03T10:00:00Z');

  insert into public.payments (user_id, booking_id, amount, payment_date, method, notes) values
    (v_uid, bk1, 15000, '2026-10-21', 'Cash', 'Advance'),
    (v_uid, bk3, 40000, '2026-10-23', 'Bank', 'Advance'),
    (v_uid, bk4, 20000, '2026-10-23', 'Cash', 'Advance'),
    (v_uid, bk5, 30000, '2026-10-24', 'Bank', 'Advance'),
    (v_uid, bk6, 20000, '2026-10-25', 'Cash', 'Advance'),
    (v_uid, bk9, 25000, '2026-10-28', 'Card', 'Advance'),
    (v_uid, bk10, 50000, '2026-10-29', 'Bank', 'Advance'),
    (v_uid, bk12, 20000, '2026-10-31', 'Cash', 'Advance'),
    (v_uid, bk14, 60000, '2026-11-02', 'Bank', 'Advance'),
    (v_uid, bk1, 30000, '2026-11-04', 'Cash', 'Partial payment');
end;
$$;

grant execute on function public.reset_demo_data() to authenticated;
