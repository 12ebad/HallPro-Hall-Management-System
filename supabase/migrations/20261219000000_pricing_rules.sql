-- Dynamic pricing rules for halls (weekend / seasonal peak pricing)
create table public.pricing_rules (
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

create index pricing_rules_user_id_idx on public.pricing_rules (user_id);
create index pricing_rules_hall_id_idx on public.pricing_rules (hall_id);
create index pricing_rules_active_idx on public.pricing_rules (hall_id, is_active);

-- Only one floating weekend rule and one base weekday rule per hall.
create unique index pricing_rules_one_weekend_per_hall
  on public.pricing_rules (hall_id)
  where day_type = 'weekend' and date_range_start is null and date_range_end is null;

create unique index pricing_rules_one_weekday_per_hall
  on public.pricing_rules (hall_id)
  where day_type = 'weekday' and date_range_start is null and date_range_end is null;

alter table public.pricing_rules enable row level security;

create policy "pricing_rules_all_own" on public.pricing_rules
  for all
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.halls h
      where h.id = hall_id and h.user_id = auth.uid()
    )
  );

alter publication supabase_realtime add table public.pricing_rules;
