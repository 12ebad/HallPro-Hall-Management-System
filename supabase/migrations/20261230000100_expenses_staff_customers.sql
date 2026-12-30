-- Real database tables for Expenses and Staff & Waiters, plus automatic
-- customer creation from bookings. Existing rows are never deleted.

-- ---------------------------------------------------------------------------
-- Expenses
-- ---------------------------------------------------------------------------
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null,
  category text not null default 'Other',
  amount numeric(12, 2) not null default 0 check (amount >= 0),
  date date not null default current_date,
  payment_method text not null default 'Cash',
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists expenses_user_id_idx on public.expenses (user_id);
create index if not exists expenses_date_idx on public.expenses (date);

alter table public.expenses enable row level security;

drop policy if exists "expenses_select_active" on public.expenses;
create policy "expenses_select_active" on public.expenses
  for select to authenticated
  using (public.is_active_user());

drop policy if exists "expenses_manager_write" on public.expenses;
create policy "expenses_manager_write" on public.expenses
  for all to authenticated
  using (public.current_profile_role() in ('admin', 'manager'))
  with check (public.current_profile_role() in ('admin', 'manager'));

-- ---------------------------------------------------------------------------
-- Staff & Waiters (non-login hall workers)
-- ---------------------------------------------------------------------------
create table if not exists public.staff (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  phone text not null default '',
  role text not null default 'Waiter'
    check (role in ('Waiter', 'Cook', 'Cleaner', 'Guard', 'Manager')),
  monthly_salary numeric(12, 2) not null default 0 check (monthly_salary >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists staff_user_id_idx on public.staff (user_id);

alter table public.staff enable row level security;

drop policy if exists "staff_select_active" on public.staff;
create policy "staff_select_active" on public.staff
  for select to authenticated
  using (public.is_active_user());

drop policy if exists "staff_manager_write" on public.staff;
create policy "staff_manager_write" on public.staff
  for all to authenticated
  using (public.current_profile_role() in ('admin', 'manager'))
  with check (public.current_profile_role() in ('admin', 'manager'));

-- Realtime for live updates across open tabs/devices.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'expenses'
  ) then
    alter publication supabase_realtime add table public.expenses;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'staff'
  ) then
    alter publication supabase_realtime add table public.staff;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Customers: auto-create from bookings (dedupe by phone OR name) and keep synced.
-- ---------------------------------------------------------------------------
create or replace function public.ensure_booking_customer(
  p_user_id uuid,
  p_name text,
  p_phone text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text := btrim(coalesce(p_name, ''));
  v_phone text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_exists boolean;
begin
  if v_name = '' then
    return;
  end if;

  if v_phone <> '' then
    select exists (
      select 1 from public.customers c
      where c.user_id = p_user_id
        and (
          regexp_replace(coalesce(c.phone, ''), '\D', '', 'g') = v_phone
          or lower(btrim(c.full_name)) = lower(v_name)
        )
    ) into v_exists;
  else
    select exists (
      select 1 from public.customers c
      where c.user_id = p_user_id
        and lower(btrim(c.full_name)) = lower(v_name)
    ) into v_exists;
  end if;

  if not v_exists then
    insert into public.customers (user_id, full_name, phone)
    values (p_user_id, v_name, btrim(coalesce(p_phone, '')));
  end if;
end;
$$;

-- Backfill customers for all existing bookings without removing current rows.
do $$
declare
  rec record;
begin
  for rec in
    select distinct user_id, customer_name, customer_phone
    from public.bookings
    where btrim(coalesce(customer_name, '')) <> ''
  loop
    perform public.ensure_booking_customer(rec.user_id, rec.customer_name, rec.customer_phone);
  end loop;
end $$;

create or replace function public.sync_booking_customer()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.ensure_booking_customer(new.user_id, new.customer_name, new.customer_phone);
  return new;
end;
$$;

drop trigger if exists sync_booking_customer on public.bookings;
create trigger sync_booking_customer
  after insert or update of customer_name, customer_phone on public.bookings
  for each row execute function public.sync_booking_customer();
