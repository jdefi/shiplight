# Shiplight Documentation

Public technical documentation for Shiplight.

- [Architecture](architecture.md) — components, generation flow, reliability principles, and the deployment log
- [Netlify primitives](netlify-primitives.md) — how AI Gateway and Netlify Database power the product
- [Privacy overview](privacy.md) — intended data handling and user-facing commitments

For roadmap, status, internal research, prompts, and competition planning, see the private documentation maintained outside this repository.

## Features

- **Year in review, any year** — enter a GitHub username and a year
  (2008–2100) to generate a recap. The current year reads the live public
  events feed; previous years are reconstructed from date-persistent GitHub
  sources (Search API commits/issues/PRs and the repos list), since the
  events feed only retains ~90 days.
- **Grounding first** — every statistic is calculated deterministically from
  normalized public activity; AI Gateway adds interpretation and story copy
  only, validated against a strict schema, with deterministic fallbacks.
- **Persistent, shareable recaps** — recaps are stored in Netlify Database
  and served from a stable `/r/[slug]` URL.
- **Ship Card** — an optional, non-Web3 keepsake (SVG or PNG download)
  rendered from the recap facts, with a deterministic archetype
  (e.g. Builder, Pathfinder, Finisher, Night Shift, Steward) and a
  browser-local collection at `/cards`.
- **Social sharing** — recap and card pages offer X, Facebook, Telegram,
  WhatsApp, LinkedIn, and Email share links, copy-link, and the native
  share sheet where available.

See the [deployment log](architecture.md#deployments) in Architecture for
the dated history of these features.
