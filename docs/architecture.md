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
