<<<<<<< HEAD
# CORTEX OS

> Mission control dashboard for scattered minds. Built with Next.js 15, React 19, Tailwind CSS 4, and Supabase.

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com)
2. Go to **Authentication → Providers** and enable Email provider
3. **Disable** "Confirm email" (for dev — re-enable for production)
4. Go to **SQL Editor** and run the contents of `supabase-schema.sql`

### 3. Configure environment

```bash
cp .env.local.example .env.local
```

Fill in your Supabase URL and anon key from **Project Settings → API**.

### 4. Run dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — you'll be redirected to `/login`.

---

## Features

- **Mission Control** — daily overview of tasks, projects, ideas + stats
- **Task Manager** — drag-to-reorder, inline editing, time tracker, progress sliders, category/time filters
- **Project Radar** — project cards with auto-calculated progress, status management
- **Idea Vault** — Kanban board (Raw → Developing → Promoted → Shelved) with drag between columns
- **Trash Bin** — 7-day soft delete recovery for tasks and ideas
- **Quick Capture** — global `Ctrl+K` modal to capture tasks or ideas without breaking flow

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+K` / `Cmd+K` | Open Quick Capture |

## Tech Stack

- **Next.js 15** with App Router + Turbopack
- **React 19**
- **TypeScript**
- **Tailwind CSS 4** — CSS-native config with `@theme`
- **Supabase** — Postgres + Row Level Security + Auth
- **framer-motion** — animations (not used for drag/drop)
- **lucide-react** — icons
- **date-fns** — date utilities
- **clsx + tailwind-merge** — className utility (`cn()`)

## Drag and Drop

Both the Task Manager and Idea Vault use the **HTML5 Drag and Drop API** — no external drag libraries. This was intentional for reliability and performance.

Task Manager drag: manual sort mode only, disabled when time filter is active.
Idea Vault drag: drag cards between status columns to update their status.

## Database Schema

See `supabase-schema.sql` for the complete schema with RLS policies.

All user data is scoped by `user_id` with Row Level Security.
Tasks and ideas use **soft delete** (`deleted_at` timestamp) — nothing is hard deleted.
=======
# cortex-os-v2
>>>>>>> 81561842831020a69158348dc90aeba51b43a5be
