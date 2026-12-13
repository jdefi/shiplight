import {
  type ActivityEvent,
  type IngestedProfile,
  type IngestionResult,
  type IngestionState,
} from "@shared/recap";
import {
  GitHubClient,
  GitHubNotFoundError,
  GitHubRateLimitError,
  type RawEvent,
} from "../github/client";
import {
  normalizeEventPage,
  normalizeHistoricalCommit,
  normalizeHistoricalIssue,
  normalizeHistoricalRepo,
} from "../github/normalize";
import { parseGithubLogin } from "../github/parse";
import type { IngestionRepository } from "./repository";

export interface IngestDeps {
  client: GitHubClient;
  repository: IngestionRepository;
  now?: () => Date;
}

export interface IngestOptions {
  /** GitHub login or profile URL. */
  input: string;
  year: number;
  /** Resume an interrupted run instead of starting over. */
  resume?: boolean;
}

function freshState(login: string, year: number, now: Date): IngestionState {
  return {
    login,
    year,
    status: "incomplete",
    nextPage: 1,
    eventsIngested: 0,
    lastError: null,
    updatedAt: now.toISOString(),
  };
}

async function savedState(
  repository: IngestionRepository,
  state: IngestionState,
  now: Date,
): Promise<void> {
  await repository.saveState({ ...state, updatedAt: now.toISOString() });
}

function errorState(
  state: IngestionState,
  code: IngestionState["lastError"] extends null
    ? never
    : NonNullable<IngestionState["lastError"]>["code"],
  message: string,
  retryable: boolean,
  resumeAt: number | null,
  now: Date,
): IngestionState {
  return {
    ...state,
    status: "error",
    lastError: { code, message, retryable, resumeAt },
    updatedAt: now.toISOString(),
  };
}

/**
 * Ingest one profile-year of public GitHub activity.
 *
 * Idempotent: events are keyed by (source, externalId), so re-running the
 * ingestion never duplicates events. Resumable: when interrupted (rate limit,
 * transient failure) the state stores the next page cursor; passing
 * `resume: true` continues from there.
 */
export async function ingestProfileYear(
  deps: IngestDeps,
  options: IngestOptions,
): Promise<IngestionResult> {
  const { client, repository } = deps;
  const now = deps.now ?? (() => new Date());

  const login = parseGithubLogin(options.input);
  if (!login) {
    throw new InvalidLoginError(options.input);
  }

  let state: IngestionState;
  let profile: IngestedProfile;

  try {
    profile = await client.fetchProfile(login);
  } catch (error) {
    const fallback = freshState(login, options.year, now());
    const state_ =
      error instanceof GitHubRateLimitError
        ? errorState(fallback, "rate_limited", error.message, true, error.resumeAt, now())
        : error instanceof GitHubNotFoundError
          ? errorState(fallback, "github_not_found", error.message, false, null, now())
          : errorState(fallback, "github_unavailable", String(error), true, null, now());
    await savedState(repository, state_, now());
    throw error;
  }

  await repository.upsertProfile(profile);

  const year = options.year;
  const currentYear = now().getUTCFullYear();
  if (year < currentYear) {
    return ingestHistoricalYear({ client, repository, profile, year, now });
  }
  if (year > currentYear) {
    const empty: IngestionState = {
      ...freshState(login, year, now()),
      status: "complete",
      nextPage: null,
    };
    await savedState(repository, empty, now());
    return { state: empty, profile };
  }

  const existing = options.resume ? await repository.getState(login, options.year) : null;
  const complete = existing?.status === "complete";
  state = existing ?? freshState(login, options.year, now());

  if (complete) {
    state.eventsIngested = await repository.countEvents(login, options.year);
    await savedState(repository, state, now());
    return { state, profile };
  }

  let page = state.nextPage ?? 1;
  while (page !== null) {
    let rawEvents: RawEvent[];
    let nextPage: number | null;
    try {
      const result = await client.fetchEventsPage(login, page);
      rawEvents = result.events;
      nextPage = result.nextPage;
    } catch (error) {
      const failed: IngestionState = { ...state, nextPage: page };
      if (error instanceof GitHubRateLimitError) {
        state = errorState(failed, "rate_limited", error.message, true, error.resumeAt, now());
      } else if (error instanceof GitHubNotFoundError) {
        state = errorState(failed, "github_not_found", error.message, false, null, now());
      } else {
        state = errorState(failed, "github_unavailable", String(error), true, null, now());
      }
      await savedState(repository, state, now());
      return { state, profile };
    }

    const events: ActivityEvent[] = normalizeEventPage(rawEvents, { profile, year: options.year });
    if (events.length > 0) {
      await repository.upsertEvents(login, events);
      state.eventsIngested = await repository.countEvents(login, options.year);
    }

    if (nextPage === null) {
      state.nextPage = null;
      state.status = "complete";
      state.lastError = null;
      await savedState(repository, state, now());
      return { state, profile };
    }

    page = nextPage;
    state.nextPage = page;
    await savedState(repository, state, now());
  }

  state.status = "complete";
  await savedState(repository, state, now());
  return { state, profile };
}

export class InvalidLoginError extends Error {
  readonly code = "invalid_request" as const;

  constructor(input: string) {
    super(`Invalid GitHub login: ${input}`);
    this.name = "InvalidLoginError";
  }
}

interface HistoricalDeps {
  client: GitHubClient;
  repository: IngestionRepository;
  profile: IngestedProfile;
  year: number;
  now: () => Date;
}

/**
 * Ingest a profile for a previous year. GitHub's public events feed only
 * retains ~90 days, so historical recaps are built from the Search API
 * (commits, issues, pull requests) plus the repositories list — all of which
 * persist with their original dates.
 */
async function ingestHistoricalYear({
  client,
  repository,
  profile,
  year,
  now,
}: HistoricalDeps): Promise<IngestionResult> {
  const login = profile.login;
  const from = `${year}-01-01`;
  const to = `${year}-12-31`;
  const context = { profile, year };

  const completeState = (): IngestionState => ({
    ...freshState(login, year, now()),
    status: "complete",
    nextPage: null,
  });

  try {
    let page = 1;
    for (;;) {
      const result = await client.fetchIssueSearchPage(login, from, to, page);
      const events = result.items.flatMap((item) => normalizeHistoricalIssue(item, context));
      if (events.length > 0) await repository.upsertEvents(login, events);
      if (result.nextPage === null) break;
      page = result.nextPage;
    }

    page = 1;
    for (;;) {
      const result = await client.fetchCommitSearchPage(login, from, to, page);
      const events = result.items
        .map((item) => normalizeHistoricalCommit(item, context))
        .filter((event): event is ActivityEvent => event !== null);
      if (events.length > 0) await repository.upsertEvents(login, events);
      if (result.nextPage === null) break;
      page = result.nextPage;
    }

    page = 1;
    for (;;) {
      const result = await client.fetchReposPage(login, page);
      const events = result.repos
        .map((repo) => normalizeHistoricalRepo(repo, context))
        .filter((event): event is ActivityEvent => event !== null);
      if (events.length > 0) await repository.upsertEvents(login, events);
      if (result.nextPage === null) break;
      page = result.nextPage;
    }
  } catch (error) {
    const fallback = freshState(login, year, now());
    const state =
      error instanceof GitHubRateLimitError
        ? errorState(fallback, "rate_limited", error.message, true, error.resumeAt, now())
        : error instanceof GitHubNotFoundError
          ? errorState(fallback, "github_not_found", error.message, false, null, now())
          : errorState(fallback, "github_unavailable", String(error), true, null, now());
    await savedState(repository, state, now());
    throw error;
  }

  const state = completeState();
  state.eventsIngested = await repository.countEvents(login, year);
  await savedState(repository, state, now());
  return { state, profile };
}
