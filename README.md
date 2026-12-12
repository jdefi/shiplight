# Shiplight

> **The light you left behind.**

Shiplight turns a builder's year of shipping into a cinematic, personalized story—and an optional
digital keepsake.

Shiplight is a 2026 Netlify Unwrapped Week 2 entry. It uses **Netlify AI Gateway** to interpret real
GitHub activity and **Netlify Database** to persist the activity, semantic themes, and shareable
recap.

[Competition details](https://www.netlify.com/unwrapped/) · [Architecture](docs/architecture.md) ·
[Privacy](docs/privacy.md) · [Netlify primitives](docs/netlify-primitives.md)

## What it does

Enter a public GitHub username to create a personalized **Shiplight 2026** recap:

- Discover the first spark of your year of building
- See your shipping rhythm, streaks, and most active periods
- Explore the projects and ideas that received sustained attention
- Understand your creative range and collaboration patterns
- Read a grounded, personalized story generated from your real activity
- Share a persistent recap URL
- Optionally create a downloadable **Ship Card**

Every displayed statistic is calculated from normalized activity. AI adds interpretation and voice;
it does not invent the facts.

## The Ship Card

The Ship Card is an optional, secondary keepsake generated from a completed recap.

It is intentionally **non-Web3**: no wallet, transaction, gas, token, signature, blockchain, or
testnet. Users can download and share the card, and optionally keep it in a browser-local
collection.

## Netlify primitives

### AI Gateway

Shiplight uses AI Gateway to:

- Discover semantic themes in significant activity
- Interpret deterministic evidence into a card archetype
- Generate schema-validated chapter headlines and story copy
- Produce a grounded "year in one sentence"

### Netlify Database

Shiplight uses Netlify Database to:

- Store normalized GitHub activity
- Persist calculated statistics
- Store semantic theme vectors with pgvector
- Save generated story chapters and public recaps
- Support stable share URLs and optional Ship Card records

See [Netlify primitives](docs/netlify-primitives.md) for the product-level integration.

## Architecture at a glance

```text
GitHub public activity
        │
        ▼
Ingestion and normalization
        │
        ▼
Netlify Database ◄──────────► AI Gateway
        │                    semantic themes
        ▼                    and narrative
Deterministic analysis
        │
        ▼
Persistent public recap
        │
        ├── Cinematic story
        ├── Share URL
        └── Optional Ship Card
```

See [Architecture](docs/architecture.md) for the detailed design.

## Local development

Requirements: Node.js 24 (current stable LTS) and npm.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The readiness endpoint is available at
[http://localhost:3000/api/health](http://localhost:3000/api/health) when running through Netlify Dev
(`netlify dev`).

## Quality checks

```bash
npm run check
npm run build
```

`npm run check` runs ESLint, the Prettier formatting check, TypeScript type checking, and the Vitest
test suite. Individual commands are also available as `npm run lint`, `npm run format:check`,
`npm run typecheck`, and `npm run test`.

## Netlify configuration

`netlify.toml` configures the Next.js adapter, the Node.js version (`NODE_VERSION = "24"`), the
build and local-development commands, and the Netlify Functions directory. The health function
mounts itself at `/api/health` through its own function config. Runtime configuration is documented
in `.env.example`; no credentials are stored in the repository.

## Project status

This repository includes the Netlify Unwrapped 2026 foundation, GitHub ingestion, deterministic
analysis, AI Gateway-backed story generation with deterministic fallback, recap APIs, recap/generation
pages, and an optional non-Web3 SVG Ship Card. Database persistence uses Netlify Database when
connected and a clearly separated in-memory fallback otherwise. pgvector semantic themes and live
production verification remain deployment-dependent follow-ups.

## Privacy

Shiplight is designed around public GitHub data and data minimization. No account is required for
the core experience.

Read the [privacy overview](docs/privacy.md).

## Repository layout

```text
netlify-unwrapped/
├── docs/                          # Public technical documentation
├── public/                        # Publishable static assets
├── shared/                        # Shared API contract and types
├── src/
│   ├── app/                       # Browser application
│   └── server/
│       ├── github/                # GitHub client, parsing, normalization
│       └── ingest/                # Idempotent, resumable ingestion service
├── netlify/
│   ├── functions/                 # Netlify Functions
│   └── database/migrations/       # Netlify Database migrations
└── tests/                         # Automated tests with fixtures
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Security issues are handled privately
— see [SECURITY.md](SECURITY.md). Please do not include secrets, personal
access tokens, private prompts, or production data in commits.

## License

Released under the [MIT License](LICENSE).
