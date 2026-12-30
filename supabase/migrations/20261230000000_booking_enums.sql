-- Booking status/event type values are stored as text in this project.
-- Normalise the legacy "Booked" status to "Confirmed" without deleting any rows.
update public.bookings
set status = 'Confirmed'
where status = 'Booked';

-- Keep the allowed values documented for future installs. Existing legacy values
-- remain valid so historical real data is never lost.
comment on column public.bookings.status is
  'Booking status: Confirmed, Pending, Cancelled, Completed (legacy Booked normalised to Confirmed)';

comment on column public.bookings.event_type is
  'Event type: Walima, Baraat, Mehndi, Birthday, Wedding, Engagement, Meeting, Conference, Reception, Other';
