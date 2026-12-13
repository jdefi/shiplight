# Architecture

Shiplight separates verified data, AI interpretation, and presentation so that every story remains grounded in real activity.

## Overview

```text
Browser
  │ generation request / public recap request
  ▼
Netlify Functions
  ├── GitHub ingestion and normalization
  ├── Deterministic analysis
  ├── AI Gateway adapter
  ├── Database repository layer
  └── Ship Card renderer
  │
  ▼
Netlify Database
  ├── activity_events
  ├── activity_stats
  ├── semantic_themes (pgvector)
  ├── recaps
  ├── story_beats
  └── ship_cards
```

## Responsibilities

### Browser

- Collects a GitHub username
- Shows truthful processing states
- Renders the persistent recap contract
- Provides reduced-motion and static fallbacks
- Shares the recap and optional Ship Card

### Server

- Authenticates to GitHub and handles pagination and rate limits
- Normalizes data into idempotent activity events
- Calculates statistics without model involvement
- Calls AI Gateway with constrained facts and structured schemas
- Stores and retrieves stable recap payloads
- Renders the optional Ship Card

### Database

- Stores the normalized evidence used to generate a recap
- Stores calculation outputs separately from source activity
- Stores semantic themes and vectors
- Stores public recaps and story beats
- Stores optional card metadata without blockchain semantics

## Generation flow

1. Normalize the requested GitHub login and year.
2. Upsert the source profile.
3. Fetch activity with pagination and respect rate limits.
4. Normalize records into idempotent activity events.
5. Calculate deterministic statistics.
6. Select significant evidence for semantic analysis.
7. Generate and persist semantic themes with pgvector.
8. Generate schema-validated story beats from facts and themes.
9. Persist the recap and chapters.
10. Return a stable share slug.

## Reliability principles

- The client never computes authoritative statistics.
- The model never supplies authoritative numbers.
- A recap is calculated once and reused for shared views.
- Missing data produces an honest sparse recap, not invented content.
- AI, vector, and card failures have independent fallbacks.
- The core recap does not depend on the Ship Card.

## Security boundaries

- GitHub, database, AI Gateway, and rendering credentials remain server-side.
- Request bodies and years are validated.
- Generation and card endpoints require abuse controls.
- User-provided text is escaped when rendered.
- Client-supplied facts are never accepted as authoritative card data.

## Deployments

Each entry below is one pushed commit on `main` that Netlify builds and serves
from the same source tree. `npm run check` (lint, format check, typecheck, and
the Vitest suite) must pass before a change is pushed; `npm run build` is run
locally as a pre-push smoke test.

### 2026-12-13 — `31d2055` Social share buttons

- Added a reusable `ShareButtons` component (X, Facebook, Telegram, WhatsApp,
  LinkedIn, Email, copy-link, and the native Web Share API where available),
  mounted on the recap page (`/r/[slug]`) and the Ship Card page
  (`/r/[slug]/card`) with personalized pre-filled text.
- Share URLs are built from each viewer's own `window.location.origin`, so
  they work on any domain; no third-party SDKs, widgets, or tracking pixels.

### 2026-12-13 — `465a03a` Real PNG download for the Ship Card

- The card page's "Download PNG" now rasterizes the SVG client-side
  (Image + canvas → PNG blob), so it works regardless of serverless
  native-binary bundling.
- The server `?format=png` route no longer masks a failed conversion as SVG:
  it returns a JSON error, and both PNG and SVG responses now use
  `Content-Disposition: attachment`.
- Card-page copy changed to "No account or payment required."

### 2026-12-13 — `720e047` Previous-year recaps actually work

- GitHub's public events feed only retains ~90 days, so past years previously
  produced empty recaps. For `year < currentYear`, ingestion now uses
  date-persistent sources: the Search API for commits and issues/PRs
  (including merges) and the repos list for created repositories and
  languages. The current year keeps the richer events feed; future years
  return a complete, honest zero-event recap.

### 2026-12-13 — `2267f71` Editable year selector

- The home-page year control (server-rendered input without `onChange`) was
  read-only; it is now a client component with a synced dropdown
  (2100 → 2008) plus a manual number input.
- Only the number input submits `name="year"`, preserving the existing
  `/generate?login=…&year=…` flow and the 2008–2100 validation.

### 2026-12-13 — `a5388db` P1 enhancements

- Visible year input on the home form (2008–2100).
- Extended Ship Card archetypes (Pathfinder, Finisher, Night Shift, Steward)
  with per-archetype SVG styling, chosen by deterministic rules.
- Browser-local Ship Card collection backed by `localStorage`
  (add from the card page, manage at `/cards`); storage is best-effort and
  never blocks a recap.
- Server-side SVG → PNG conversion with `sharp` at
  `/api/recaps/[slug]/card?format=png` (see `465a03a` for the client-side
  follow-up).
