# Coles A/B Test Lab — V1 Plan

One-pager covering the remaining work and the decisions that need sign-off
before I build it out. Defaults are my recommendation — override anything you
disagree with.

## Stack (already in place)

- **Next.js 14** (App Router, TypeScript)
- **Static export** (`output: 'export'`) — site ships as plain HTML/CSS/JS in `/out`
- **Plain CSS** with Coles brand tokens (no Tailwind — smaller surface, easier brand control)
- **sharp** for image compression during ingestion
- **Dev-only API routes** under `/api/admin/*` for the admin UI; guarded so they cannot run in a production build
- **Data flow:** `/data/tests/<slug>/test.json` + images → ingestion pipeline → `/public/generated/data.json` + optimised `/public/tests/<slug>/...` → rendered by React

## Decisions (my defaults in bold)

| # | Decision | Default | Alt |
|---|---|---|---|
| 1 | **Upvotes persistence** | **localStorage per-browser** (no backend on a static site) | Write back into `test.json` from admin UI |
| 2 | **Admin "rebuild" button** | **Spawn `node scripts/rebuild.mjs` from dev-only API route, stream logs to the UI** | Admin only saves files; user runs `npm run rebuild` from terminal |
| 3 | **Coles logo** | **Placeholder inline SVG wordmark** ("Coles" in brand red, rounded) | You drop in a real asset at `/public/coles-logo.svg` and I wire it up |
| 4 | **Image compression** | **webp, quality 82, max long edge 1600px** | Tune on request |
| 5 | **Admin auth** | **None** (guarded to `NODE_ENV==='development'` + bound to localhost) | Shared secret in `.env.local` |
| 6 | **V2/V3 features** | **Defer.** Schema already supports `workingOn` and `contributor` fields, but no UI for them in V1 | Stub UI now |

## Files to create in the next pass

**App shell**
- `app/layout.tsx` — global layout, header, footer, font setup
- `app/page.tsx` — home (proposed/upcoming + completed sections, filters, search, stats)
- `app/admin/page.tsx` — dev-only admin UI (hidden from static export)

**Components**
- `components/Header.tsx` — sticky header with Coles logo + nav
- `components/ColesLogo.tsx` — inline SVG placeholder
- `components/Filters.tsx` — journey / outcome / status + full-text search
- `components/StatsBanner.tsx` — avg uplift, biggest lifts, top unactioned recs
- `components/TestCard.tsx` — hypothesis, before/after, metrics, uplift, recs, upvote, explorations toggle
- `components/Lightbox.tsx` — image zoom for control/variant/exploration
- `components/Upvote.tsx` — localStorage-backed upvote pill
- `components/admin/TestForm.tsx` — all metadata fields + metrics/recs editors
- `components/admin/ImageDropzone.tsx` — drag-drop for control/variant/exploration
- `components/admin/AdminShell.tsx` — sidebar list + editor pane

**API (dev-only)**
- `app/api/admin/tests/route.ts` — GET list, POST create
- `app/api/admin/tests/[id]/route.ts` — GET / PUT / DELETE one test
- `app/api/admin/tests/[id]/images/route.ts` — POST upload (multipart), writes to `/data/tests/<id>/images/<set>`, compresses via sharp
- `app/api/admin/rebuild/route.ts` — POST spawns `scripts/rebuild.mjs`, streams stdout

**Misc**
- `app/not-found.tsx` — branded 404 for the static export
- `README.md` — quickstart (already partially covered by `data/README.md`)

## Out of scope for V1

- Deployment config (you host wherever you like; `/out` is portable)
- Authentication on the public site
- Server-side analytics / event tracking
- V2: "someone is working on this" UI (schema supports it, no form yet)
- V3: designer contribution flow from other squads (schema supports `contributor`, no submission flow yet)
- Figma MCP ingestion (the schema and folder layout are MCP-ready; the swap is a focused task when MCP access is granted — replace `listTestFolders()` in `scripts/build-data.mjs` with the MCP fetch)

## Single-command workflow

```
npm install          # once
npm run dev          # dev + admin at http://localhost:3000  (admin at /admin)
npm run rebuild      # ingest + static build into /out
```

## Acceptance checklist for V1

- [ ] `npm run rebuild` produces a working static site in `/out`
- [ ] Home shows proposed/upcoming section and completed section
- [ ] Each card shows hypothesis, before/after images, metrics, uplift, recommendations, exploration images (toggle/lightbox), upvote
- [ ] Filters (journey / outcome / status) and full-text search work client-side
- [ ] Stats banner computes avg uplift, biggest lift, top unactioned recommendation
- [ ] Live-in-product vs. pending recommendation status visible per card
- [ ] `npm run dev` exposes `/admin` with create/edit, drag-drop image upload with compression, and a one-click rebuild button
- [ ] Admin routes are absent from the static export (`/out` contains no `/admin` or `/api` directories)
- [ ] Strict Coles palette applied throughout (#E01A22, #303840, #FFFFFF, #E0E0E0)
