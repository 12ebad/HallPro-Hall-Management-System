# HallPro — Hall Management System

A modern hall booking and event management dashboard built with **Next.js 15**, **React 19**, **Tailwind CSS**, **Framer Motion**, **GSAP** and **Supabase**.

## Features

- Dashboard with animated stats, monthly/weekly/daily booking calendar and upcoming events
- Manage halls, customers, bookings and payments (full CRUD)
- Booking conflict detection (same hall, date and overlapping time)
- Reports with date-range revenue, event breakdown and CSV export
- Settings for business profile and currency
- **Demo mode** with sample data that persists in `localStorage` — no backend required
- Optional Supabase auth + Postgres + realtime sync

## Getting started

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. The app opens directly in **demo mode** with sample data and needs no configuration.

### Demo mode

When there is no authenticated Supabase session, the app runs entirely on the client:

- Sample data lives in `src/lib/mock-data.ts`
- Changes are saved to `localStorage` under `hallpro_demo_v1`
- Use **Settings → Load Sample Data** to reset

## Supabase setup (optional)

1. Install Docker (required by the Supabase CLI).
2. Start the local stack:

   ```bash
   npx supabase start
   ```

3. Copy the environment file and fill in the values printed by `supabase start`:

   ```bash
   cp .env.example .env.local
   ```

   ```
   NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>
   ```

4. Apply the migration:

   ```bash
   npx supabase db reset
   ```

5. Create a user in Supabase Studio (<http://127.0.0.1:54323>) under **Authentication → Users**, then sign in at `/login`.

Without valid Supabase credentials the app automatically falls back to demo mode.

## Scripts

| Script             | Description                     |
| ------------------ | ------------------------------- |
| `npm run dev`      | Start the development server    |
| `npm run build`    | Create a production build       |
| `npm run start`    | Run the production build        |
| `npm run lint`     | Lint with ESLint                |
| `npm run typecheck`| Type-check with TypeScript      |

## Project structure

```
src/app          App Router pages, layouts, error/loading states
src/components   Feature UI (dashboard, bookings, halls, ...)
src/lib          Types, data mappers, store, Supabase clients, utils
supabase         Local Supabase config and SQL migrations
```
