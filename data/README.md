# Data folder

This is the input side of the ingestion pipeline. Each A/B test gets its own
folder:

```
data/
└── tests/
    └── <slug>/
        ├── test.json           # metadata for the test
        └── images/
            ├── control/        # "before" screenshots
            ├── variant/        # "after" screenshots
            └── exploration/    # alternative variants that were explored
```

Run `npm run ingest` (or `npm run rebuild`) to regenerate the site data bundle
from the contents of this folder. The same structure is what a future Figma
MCP integration will write into, so manual ingestion and MCP ingestion can
coexist.

## `test.json` schema

See `lib/types.ts` for the full TypeScript type. Minimum required fields:

| Field             | Type                                       |
| ----------------- | ------------------------------------------ |
| `id`              | string (slug, matches folder name)         |
| `name`            | string                                     |
| `hypothesis`      | string                                     |
| `journeySection`  | string                                     |
| `status`          | `proposed` \| `in-progress` \| `completed` |
| `outcome`         | `win` \| `loss` \| `inconclusive` \| `pending` |
| `upliftPercentage`| number \| null                             |
| `metrics`         | `{ name, baseline?, variant?, delta?, unit? }[]` |
| `recommendations` | `{ text, actioned, liveInProduct? }[]`     |
| `tags`            | string[]                                   |
