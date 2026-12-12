-- Shiplight initial schema.
-- Aligned with the public architecture documentation (docs/architecture.md).
-- Ingestion idempotency relies on the unique constraint on
-- (profile_id, source, external_id) in activity_events.

create extension if not exists vector;

create table if not exists profiles (
  id uuid primary key default gen_random_uuid(),
  github_login text not null unique,
  github_id bigint,
  avatar_url text,
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists activity_events (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  source text not null default 'github',
  external_id text not null,
  repo_name text,
  event_type text not null,
  occurred_at timestamptz not null,
  title text,
  commit_count integer,
  collaborators text[] not null default '{}',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (profile_id, source, external_id)
);

create index if not exists activity_events_profile_year_idx
  on activity_events (profile_id, occurred_at);

create index if not exists activity_events_profile_type_idx
  on activity_events (profile_id, event_type);

create table if not exists activity_stats (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  year integer not null,
  metrics jsonb not null default '{}'::jsonb,
  calculation_version integer not null default 1,
  calculated_at timestamptz not null default now(),
  unique (profile_id, year)
);

create table if not exists recaps (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  year integer not null,
  status text not null default 'processing',
  summary jsonb not null default '{}'::jsonb,
  headline text,
  narrative text,
  share_slug text not null unique,
  error_code text,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (profile_id, year)
);

create table if not exists story_beats (
  id uuid primary key default gen_random_uuid(),
  recap_id uuid not null references recaps(id) on delete cascade,
  chapter text not null,
  title text not null,
  body text not null,
  facts jsonb not null default '{}'::jsonb,
  display_order integer not null,
  created_at timestamptz not null default now(),
  unique (recap_id, chapter)
);

create table if not exists semantic_themes (
  id uuid primary key default gen_random_uuid(),
  recap_id uuid not null references recaps(id) on delete cascade,
  label text not null,
  summary text not null,
  evidence jsonb not null default '[]'::jsonb,
  embedding vector(1536),
  created_at timestamptz not null default now()
);

create table if not exists ship_cards (
  id uuid primary key default gen_random_uuid(),
  recap_id uuid not null references recaps(id) on delete cascade,
  card_code text not null unique,
  archetype text not null,
  title text not null,
  statement text not null,
  image_path text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (recap_id)
);
