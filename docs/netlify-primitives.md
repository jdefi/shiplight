# Netlify Primitives

Shiplight uses the two featured Week 2 primitives as core product capabilities rather than decorative integrations.

## Netlify AI Gateway

AI Gateway powers the part of the product that requires interpretation:

- Semantic theme extraction from significant activity
- Evidence-based archetype interpretation
- Personalized chapter headlines and body copy
- A concise narrative synthesis
- Structured generation validated against an application schema

The model receives:

- Deterministic metrics calculated by the application
- A bounded set of relevant activity evidence
- Retrieved semantic themes
- A strict output schema
- Instructions forbidding invented statistics

If AI Gateway is unavailable, the application falls back to deterministic story chapters.

## Netlify Database

Netlify Database is the system of record for generated recaps:

- Normalized GitHub activity events
- Cached deterministic statistics
- Semantic themes and pgvector embeddings
- Generated story beats
- Public recaps and share metadata
- Optional Ship Card records

The recap URL reads persisted output, so opening a shared link does not needlessly regenerate the story or repeat the AI cost.

## Why pgvector is meaningful

Shiplight does not use vector search merely to summarize arbitrary text. It uses semantic vectors to discover recurring themes across a user's activity and retrieve the strongest evidence for those themes.

This enables story chapters such as “The Collaborator” or “The Night Shift” to be grounded in related activity rather than produced from a single prompt and a handful of random chunks.

Exact ordered vector search is sufficient at the expected hackathon scale. An approximate index should only be added after measurement demonstrates a need.

## Product-visible behavior

A judge does not need to inspect the backend to understand the integration:

- The story is personalized from the user's activity through AI Gateway.
- The same recap persists and can be shared through Netlify Database.
- Theme-focused chapters show semantic grouping that raw counters cannot explain.

See [Architecture](architecture.md) for the technical flow.
