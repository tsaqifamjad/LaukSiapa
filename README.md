# KongsiLauk 🍛

Smart Malaysian food bill-splitting — split mamak and restaurant bills fairly, without the math headache.

## Tech stack

- **React 19** + **TypeScript**
- **Vite** for dev server and builds
- **Tailwind CSS v4** (via `@tailwindcss/vite` plugin)
- **Supabase** client pre-wired (features disabled until configured)

## Getting started

```bash
npm install
npm run dev      # start dev server at http://localhost:5173
npm run build    # type-check + production build
npm run preview  # preview the production build
npm run lint     # oxlint
```

## Supabase setup (optional for now)

1. Copy `.env.example` to `.env.local`
2. Fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from your Supabase project
3. The client is exposed via `getSupabaseClient()` in `src/lib/supabase/client.ts` — it returns `null` when unconfigured, so the app runs fine without it

## Project structure

```
src/
├── components/       # Reusable UI components
├── pages/            # Page-level views (currently just the landing page)
├── lib/supabase/     # Supabase client (prepared for future integration)
├── styles/           # Tailwind entry + design tokens
├── App.tsx           # App shell
└── main.tsx          # Entry point
```

## Design direction

Modern, friendly and clean, with a Malaysian food-culture palette: warm *lauk* orange as the primary colour and *pandan* green accents. Mobile-first layout that scales up gracefully on larger screens.
