# Changelog

All notable changes to this project are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this
project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Deterministic analysis with streaks, active days/months, peak day, repos and collaboration
- AI Gateway story-beat generation with schema validation and a deterministic fallback
- Recap generation/API routes and recap/generation pages
- Optional non-Web3 SVG Ship Card rendered from the stored recap facts

## [2026-12-13]

### Added

- Social share buttons (X, Facebook, Telegram, WhatsApp, LinkedIn, Email,
  copy-link, and native Web Share where available) on the recap and
  Ship Card pages, with personalized pre-filled text (`31d2055`)
- Previous-year ("historical") recap ingestion via the GitHub Search API and
  repos list, since the public events feed only retains ~90 days; the
  current year keeps the events feed, future years return a complete
  zero-event recap (`720e047`)
- Extended Ship Card archetypes (Pathfinder, Finisher, Night Shift, Steward)
  with per-archetype styling, chosen by deterministic rules (`a5388db`)
- Browser-local Ship Card collection (`localStorage`, `/cards` page)
  (`a5388db`)
- Server-side SVG-card PNG export via `sharp` at
  `/api/recaps/[slug]/card?format=png` (`a5388db`)

### Fixed

- "Download PNG" on the Ship Card page now rasterizes the SVG client-side
  (Image + canvas), so it always produces a real PNG; the server route no
  longer silently falls back to SVG on conversion failure, and both formats
  are served as attachments (`465a03a`)
- Card-page copy now reads "No account or payment required." (`465a03a`)
- Home-page year selector is editable (synced dropdown 2100 → 2008 plus a
  manual number input); previously it rendered read-only (`2267f71`)

## [0.2.0] - 2026-12-11

### Added

- GitHub ingestion service: typed API client with pagination, rate-limit
  handling (resume-able via `x-ratelimit-reset`), and optional `GITHUB_TOKEN`
- Login/profile-URL parsing (`parseGithubLogin`)
- Event normalization: public GitHub events mapped to a typed
  `ActivityEvent` vocabulary; co-authors derived from push commits;
  out-of-year and unsupported events dropped
- Idempotent, resumable ingestion orchestrator with a repository interface
  and in-memory implementation for tests
- Initial Netlify Database migration (`netlify/database/migrations/0001_init.sql`)
  with the `(profile_id, source, external_id)` uniqueness that guarantees
  idempotency
- Fixture-based tests: parsing, normalization, idempotent re-ingest,
  rate-limit resume, empty profile, missing profile, invalid login

## [0.1.0] - 2026-12-11

### Added

- Next.js 16 + TypeScript application scaffold
- Netlify Functions health endpoint (`/api/health`)
- Shared recap API contract with typed request/response schemas and validators
- Landing page with username form (disabled pending ingestion) and hero visual
- Responsive global styles with reduced-motion support
- ESLint 10, Prettier, Vitest 5, and test suite (health, contract, app shell)
- Netlify configuration, environment template, and public documentation
