# Coles A/B Test Lab

Internal Coles static site + local admin for browsing A/B test results across
the customer journey.

## Quickstart

```bash
npm install

# Dev — site + admin at http://localhost:3000  (admin lives at /admin)
npm run dev

# Re-ingest only (compresses images, regenerates public/generated/data.json)
npm run ingest

# Full rebuild: ingest + static export to /out (publish /out to any host)
npm run rebuild
```

The only command you need when adding tests is `npm run rebuild`.

## How data flows

```
data/tests/<slug>/test.json
data/tests/<slug>/images/{control,variant,exploration}/*.png
        │
        ▼   scripts/build-data.mjs  (validates + compresses with sharp)
        │
public/generated/data.json     ← read by the site
public/tests/<slug>/.../*.webp ← optimised images
        │
        ▼   next build (output: 'export')
        │
out/   ← static site, portable
```

The `/data/tests` folder structure is designed to be Figma MCP compatible:
when MCP access is available, the manual image-dropping step is replaced by
an MCP fetch, and the rest of the pipeline works unchanged. See `PLAN.md` for
decisions and out-of-scope items.

## Admin

The admin UI is **dev-only** and never part of the static export. Run
`npm run dev`, open <http://localhost:3000/admin>, and you can:

- Create or edit a test with all metadata (hypothesis, journey section,
  status, outcome, uplift, metrics, recommendations, actioned / live-in-product
  flags, tags, contributor).
- Drag & drop images into the control / variant / exploration dropzones.
  Uploads are compressed to webp before being written into the right folder.
- Click **Rebuild site data** to re-ingest without leaving the browser.

## Brand

Strict palette (see `app/globals.css`):

| Token            | Hex      |
| ---------------- | -------- |
| Primary red      | `#E01A22` |
| Alternative dark | `#303840` |
| Background       | `#FFFFFF` |
| Strokes/dividers | `#E0E0E0` |

## Scripts

| Command          | What it does                                   |
| ---------------- | ---------------------------------------------- |
| `npm run dev`    | Dev server (includes admin at `/admin`)        |
| `npm run ingest` | Re-ingest `/data/tests` → `/public/generated`  |
| `npm run build`  | Ingest + `next build` (non-export dev mode)    |
| `npm run rebuild`| Ingest + static export to `/out`               |

## Roadmap

- V2: "someone is working on this" signal for proposed tests (schema supports `workingOn`)
- V3: designer contribution flow from other squads (schema supports `contributor`)
- Figma MCP swap for manual ingestion — replace `listTestFolders()` in
  `scripts/build-data.mjs` with an MCP fetch.
