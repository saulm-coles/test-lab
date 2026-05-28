# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev          # Dev server + admin at http://localhost:3000 (admin at /admin)
npm run ingest       # Re-read /data/tests, validate JSON, compress images, write public/generated/data.json
npm run rebuild      # Ingest + static export to /out (stashes admin routes during export, restores after)
npm run build        # Ingest + next build (non-export, includes admin/API routes)
```

## Architecture

Next.js 14 App Router with TypeScript. Static export (`output: 'export'`) for the public site; dev-only admin UI and API routes that are excluded from the export.

### Data flow

```
data/tests/<slug>/test.json + images/
    → scripts/build-data.mjs (validates, compresses images via sharp to webp)
    → public/generated/data.json + public/tests/<slug>/*.webp
    → app/page.tsx reads via lib/load-tests.ts (Server Component, build-time)
    → static HTML in /out
```

### Admin is dev-only

`app/admin/` and `app/api/admin/` contain the local admin UI and its API routes. These use `force-dynamic` and filesystem writes, so they **cannot coexist with `output: 'export'`**. The rebuild script (`scripts/rebuild.mjs`) handles this by moving them to `.admin-stash/` during the Next.js export, then restoring them. All admin API routes call `assertDev()` from `lib/admin-io.ts` which throws in production.

### Key modules

- **`lib/types.ts`** — canonical `ABTest` type and related interfaces. Single source of truth for the data schema. Designed with optional Figma MCP fields (`figmaFileKey`, `figmaNodeId`, `source`) for future integration.
- **`lib/schema.ts`** — runtime validation (`validateTest`) and `slugify`. Used by both the ingestion pipeline and admin API.
- **`lib/admin-io.ts`** — filesystem CRUD for test folders. Reads/writes `data/tests/<id>/test.json`. Only imported by dev-only API routes.
- **`scripts/build-data.mjs`** — standalone Node script (ESM). Reads all test folders, validates, compresses images with sharp, outputs the aggregated JSON bundle.

### Styling

Plain CSS with Coles brand tokens in `app/globals.css`. No Tailwind. Strict palette: `--coles-red: #E01A22`, `--coles-dark: #303840`, `--coles-white: #FFFFFF`, `--coles-stroke: #E0E0E0`.

### Static export gotcha

API routes and `force-dynamic` pages cause `next build` to fail when `output: 'export'` is set. Always use `npm run rebuild` (not `next build` directly) for the static site — it handles the stash/restore cycle.

## Data folder structure

```
data/tests/<slug>/
  test.json
  images/
    control/    ← "before" screenshots
    variant/    ← "after" screenshots
    exploration/ ← alternative variants explored
```

The folder name becomes the test's `id`. The ingestion pipeline rebuilds the `images` block from folder contents on every run — image metadata in `test.json` is not authoritative.
