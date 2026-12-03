-- Performance indexes for faster booking search and filtering
create index if not exists bookings_event_date_idx on public.bookings (event_date);
create index if not exists bookings_status_idx on public.bookings (status);
create index if not exists bookings_created_at_idx on public.bookings (created_at);
create index if not exists bookings_event_date_status_idx on public.bookings (event_date, status);
