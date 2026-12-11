# Contributing

Thanks for your interest in Shiplight. This repository is under active
development for Netlify Unwrapped 2026.

## Ground rules

- Do not include secrets, personal access tokens, private prompts, or
  production data in commits, issues, or pull requests.
- Keep every displayed statistic deterministic and derived from normalized
  activity. AI adds interpretation; it never supplies facts.
- Maintain the public/private boundary: strategy, prompts, and internal
  planning stay out of this repository.

## Development

```bash
npm install
cp .env.example .env.local
npm run dev          # start the app
npm run check        # lint + format + typecheck + tests
npm run build        # production build
```

## Commit style

Use short imperative subjects with a body that explains the _why_ when it is
not obvious, for example:

```
fix: remove duplicate health route config
```

## Pull requests

- Run `npm run check` and `npm run build` before opening a PR.
- Add or update tests for behavior you change.
- Keep changes focused; separate refactors from feature work.
