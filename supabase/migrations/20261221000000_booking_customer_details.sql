-- Booking customers are standalone snapshots, not linked to the customers module.
alter table public.bookings
  add column if not exists customer_name text not null default '',
  add column if not exists customer_phone text;

update public.bookings b
set
  customer_name = coalesce(nullif(b.customer_name, ''), c.full_name, 'Customer'),
  customer_phone = coalesce(nullif(b.customer_phone, ''), c.phone, '')
from public.customers c
where b.customer_id = c.id;

update public.bookings
set customer_name = 'Customer'
where btrim(customer_name) = '';

update public.bookings
set customer_phone = coalesce(customer_phone, '');

alter table public.bookings
  alter column customer_name drop default,
  alter column customer_phone set default '',
  alter column customer_phone set not null;

alter table public.bookings drop constraint if exists bookings_customer_id_fkey;
drop index if exists public.bookings_customer_id_idx;
alter table public.bookings drop column if exists customer_id;

-- Keep demo resets working without the removed customer_id column.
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
