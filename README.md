# Gym Log

A personal, offline-first workout tracker. It's an installable PWA built with React, Vite, TypeScript and Tailwind, stores data in IndexedDB (Dexie), syncs to Supabase, and is hosted on GitHub Pages.

- First-time setup: [docs/SETUP.md](docs/SETUP.md)
- Cloud schema: [supabase/schema.sql](supabase/schema.sql)

## Commands
| Command | What it does |
|---|---|
| `npm run dev` | Local dev server (also reachable from your phone on the same Wi-Fi) |
| `npm run build` | Type-check and production build to `dist/` |
| `node scripts/make-icons.mjs` | Regenerate app icons and iPhone splash screens |

## Architecture
- `src/db`: Dexie schema. **All synced writes go through `src/db/write.ts`** (local first, then sync).
- `src/sync`: background sync engine (push dirty rows, pull by server timestamp, newest edit wins), status store, Supabase client.
- `src/auth`: email one-time-code login.
- `src/features/*`: one folder per screen or feature.
- `src/components`: shared UI.
- `src/lib`: pure helpers (schedule, ids, and later 1RM maths and OCR parsing).
