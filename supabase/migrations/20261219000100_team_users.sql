-- Team users: extend profiles, add role helpers, and apply role-based RLS

-- Extend the existing per-user profile/settings table with team fields.
-- Existing profile rows are promoted to admin; new auth users default to staff.
alter table public.profiles
  add column if not exists email text not null default '',
  add column if not exists full_name text not null default '',
  add column if not exists role text not null default 'admin'
    check (role in ('admin', 'manager', 'staff')),
  add column if not exists is_active boolean not null default true;

alter table public.profiles
  alter column role set default 'staff';

-- Backfill email/name from auth.users for existing accounts.
update public.profiles p
set
  email = coalesce(u.email, p.email),
  full_name = case
    when p.full_name = '' then coalesce(u.raw_user_meta_data ->> 'full_name', split_part(coalesce(u.email, ''), '@', 1))
    else p.full_name
  end
from auth.users u
where p.id = u.id;

-- Make sure any existing auth users without a profile row are visible in Team Users.
insert into public.profiles (id, email, full_name, role, is_active)
select
  u.id,
  coalesce(u.email, ''),
  coalesce(u.raw_user_meta_data ->> 'full_name', split_part(coalesce(u.email, ''), '@', 1)),
  'admin',
  true
from auth.users u
on conflict (id) do nothing;

-- Auto-create profile rows for new auth users. New signups are staff until an admin assigns a role.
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

-- Role helpers used by RLS and middleware-facing policies.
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

-- Non-admins may update their own business settings but cannot change role/status/email/name.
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

-- Replace per-user-only policies with role-aware team policies.
drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "profiles_insert_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;

create policy "profiles_select_own_or_admin" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.current_profile_role() = 'admin');

create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check (id = auth.uid() and role = 'staff' and is_active = true);

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = auth.uid() and public.is_active_user())
  with check (id = auth.uid());

create policy "profiles_update_admin" on public.profiles
  for update to authenticated
  using (public.current_profile_role() = 'admin')
  with check (public.current_profile_role() = 'admin');

-- Halls: all active team members can read (needed for booking details); only admin can manage.
drop policy if exists "halls_all_own" on public.halls;
create policy "halls_select_active" on public.halls
  for select to authenticated
  using (public.is_active_user());
create policy "halls_admin_write" on public.halls
  for all to authenticated
  using (public.current_profile_role() = 'admin')
  with check (public.current_profile_role() = 'admin');

-- Customers: all active members can view; admin + manager can manage; staff read-only.
drop policy if exists "customers_all_own" on public.customers;
create policy "customers_select_active" on public.customers
  for select to authenticated
  using (public.is_active_user());
create policy "customers_manager_write" on public.customers
  for all to authenticated
  using (public.current_profile_role() in ('admin', 'manager'))
  with check (public.current_profile_role() in ('admin', 'manager'));

-- Bookings: all active members can view; admin + manager can manage; staff read-only.
drop policy if exists "bookings_all_own" on public.bookings;
create policy "bookings_select_active" on public.bookings
  for select to authenticated
  using (public.is_active_user());
create policy "bookings_manager_write" on public.bookings
  for all to authenticated
  using (public.current_profile_role() in ('admin', 'manager'))
  with check (public.current_profile_role() in ('admin', 'manager'));

-- Payments: admin + manager only.
drop policy if exists "payments_all_own" on public.payments;
create policy "payments_select_manager_admin" on public.payments
  for select to authenticated
  using (public.current_profile_role() in ('admin', 'manager'));
create policy "payments_manager_admin_write" on public.payments
  for all to authenticated
  using (public.current_profile_role() in ('admin', 'manager'))
  with check (public.current_profile_role() in ('admin', 'manager'));

-- Pricing rules: admin + manager can read for booking price calculation; only admin can change pricing.
drop policy if exists "pricing_rules_all_own" on public.pricing_rules;
create policy "pricing_rules_select_manager_admin" on public.pricing_rules
  for select to authenticated
  using (public.current_profile_role() in ('admin', 'manager'));
create policy "pricing_rules_admin_write" on public.pricing_rules
  for all to authenticated
  using (public.current_profile_role() = 'admin')
  with check (public.current_profile_role() = 'admin');
