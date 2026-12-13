import type { ActivityEvent, ActivityEventType, IngestedProfile } from "@shared/recap";
import type { RawEvent, RawRepo, RawSearchCommitItem, RawSearchIssueItem } from "./client";

interface CommitPayload {
  sha?: string;
  message?: string;
  author?: { name?: string; email?: string } | null;
}

interface EventContext {
  /** The ingested profile; used to exclude the owner from collaborators. */
  profile: IngestedProfile;
  /** Keep only events within this calendar year (UTC). */
  year: number;
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function firstLine(message: string | null): string | null {
  if (!message) return null;
  const line = message.split("\n")[0].trim();
  return line.length > 0 ? line.slice(0, 280) : null;
}

function extractEventType(raw: RawEvent): ActivityEventType | null {
  const action = asString(raw.payload?.action as string | undefined);
  switch (raw.type) {
    case "PushEvent":
      return "commit_push";
    case "PullRequestEvent":
      if (action === "opened") return "pull_request_opened";
      if (action === "closed") {
        const merged = (raw.payload?.pull_request as { merged?: boolean } | undefined)?.merged;
        return merged === true ? "pull_request_merged" : "pull_request_closed";
      }
      return null;
    case "PullRequestReviewEvent":
      return "pull_request_review";
    case "IssuesEvent":
      if (action === "opened") return "issue_opened";
      if (action === "closed") return "issue_closed";
      return null;
    case "IssueCommentEvent":
      return "issue_comment";
    case "WatchEvent":
      return "star";
    case "ForkEvent":
      return "fork";
    case "ReleaseEvent":
      return "release";
    case "CreateEvent":
      return "repository_created";
    case "PublicEvent":
      return "repository_made_public";
    case "GollumEvent":
      return "wiki_edit";
    default:
      return null;
  }
}

function extractTitle(raw: RawEvent, eventType: ActivityEventType): string | null {
  const payload = raw.payload ?? {};
  switch (eventType) {
    case "commit_push": {
      const commits = (payload.commits as CommitPayload[] | undefined) ?? [];
      const first = commits[0];
      return firstLine(asString(first?.message));
    }
    case "pull_request_opened":
    case "pull_request_merged":
    case "pull_request_closed": {
      const pr = payload.pull_request as { title?: string } | undefined;
      return asString(pr?.title);
    }
    case "pull_request_review": {
      const review = payload.review as { body?: string } | undefined;
      return firstLine(asString(review?.body));
    }
    case "issue_opened":
    case "issue_closed":
    case "issue_comment": {
      const issue = payload.issue as { title?: string } | undefined;
      return asString(issue?.title);
    }
    case "release": {
      const release = payload.release as { name?: string; tag_name?: string } | undefined;
      return asString(release?.name) ?? asString(release?.tag_name);
    }
    case "repository_created": {
      const refType = asString(payload.ref_type);
      const ref = asString(payload.ref);
      return refType === "repository"
        ? "Created repository"
        : `Created ${refType ?? "ref"} ${ref ?? ""}`.trim();
    }
    case "repository_made_public":
      return "Made repository public";
    default:
      return null;
  }
}

function extractCollaborators(raw: RawEvent, profile: IngestedProfile): string[] {
  const names = new Set<string>();
  if (raw.type === "PushEvent") {
    const commits = (raw.payload?.commits as CommitPayload[] | undefined) ?? [];
    for (const commit of commits) {
      const name = asString(commit.author?.name);
      if (name) names.add(name);
    }
  }
  if (raw.actor?.login) {
    names.add(raw.actor.login);
  }
  names.delete(profile.login);
  if (profile.displayName) names.delete(profile.displayName);
  return [...names].sort();
}

function isWithinYear(occurredAt: string, year: number): boolean {
  const timestamp = Date.parse(occurredAt);
  if (Number.isNaN(timestamp)) return false;
  return new Date(timestamp).getUTCFullYear() === year;
}

/**
 * Convert one raw GitHub event into a normalized ActivityEvent.
 * Returns null when the event type is unsupported or falls outside the year.
 */
export function normalizeEvent(raw: RawEvent, context: EventContext): ActivityEvent | null {
  const externalId = asString(raw.id);
  const occurredAt = asString(raw.created_at);
  if (!externalId || !occurredAt) return null;
  if (!isWithinYear(occurredAt, context.year)) return null;

  const eventType = extractEventType(raw);
  if (!eventType) return null;

  let commitCount: number | null = null;
  if (eventType === "commit_push") {
    const size = raw.payload?.size;
    const commits = raw.payload?.commits;
    if (typeof size === "number" && Number.isInteger(size)) {
      commitCount = size;
    } else if (Array.isArray(commits)) {
      commitCount = commits.length;
    }
  }

  const title = extractTitle(raw, eventType);

  return {
    source: "github",
    externalId,
    repoName: asString(raw.repo?.name),
    eventType,
    occurredAt,
    title,
    commitCount,
    collaborators: extractCollaborators(raw, context.profile),
    metadata: {},
  };
}

/** Normalize a page of raw events, dropping unsupported and out-of-year items. */
export function normalizeEventPage(events: RawEvent[], context: EventContext): ActivityEvent[] {
  const normalized: ActivityEvent[] = [];
  for (const raw of events) {
    const event = normalizeEvent(raw, context);
    if (event) normalized.push(event);
  }
  return normalized;
}

function baseEvent(
  externalId: string,
  repoName: string | null,
  eventType: ActivityEventType,
  occurredAt: string,
  title: string | null,
  profile: IngestedProfile,
  metadata: Record<string, string | number | boolean | null> = {},
): ActivityEvent {
  return {
    source: "github",
    externalId,
    repoName,
    eventType,
    occurredAt,
    title,
    commitCount: null,
    collaborators: [],
    metadata,
  };
}

/** Repo name from `owner/repo` html_url or `https://api.github.com/repos/owner/repo`. */
function repoNameFromUrl(url: string | undefined): string | null {
  if (!url) return null;
  const trimmed = url.replace(/\/$/, "");
  const apiIndex = trimmed.indexOf("/repos/");
  if (apiIndex >= 0) {
    const parts = trimmed.slice(apiIndex + 7).split("/");
    if (parts.length >= 2 && parts[0] && parts[1]) return `${parts[0]}/${parts[1]}`;
  }
  const marker = "github.com/";
  const markerIndex = trimmed.indexOf(marker);
  if (markerIndex >= 0) {
    const parts = trimmed.slice(markerIndex + marker.length).split("/");
    if (parts.length >= 2 && parts[0] && parts[1]) return `${parts[0]}/${parts[1]}`;
  }
  return null;
}

/**
 * Convert one historical search issue/PR item into activity events.
 * Emits `issue_opened`/`pull_request_opened` at `created_at` and, when merged,
 * an additional `pull_request_merged` at `merged_at`.
 */
export function normalizeHistoricalIssue(
  item: RawSearchIssueItem,
  context: EventContext,
): ActivityEvent[] {
  const createdAt = asString(item.created_at);
  const id = typeof item.id === "number" ? String(item.id) : asString(String(item.id ?? ""));
  if (!createdAt || !id || !isWithinYear(createdAt, context.year)) return [];

  const isPullRequest = item.pull_request != null;
  const repoName = repoNameFromUrl(item.html_url) ?? repoNameFromUrl(item.repository_url);
  const title = asString(item.title);
  const events: ActivityEvent[] = [];

  events.push(
    baseEvent(
      `${isPullRequest ? "pr" : "issue"}:${id}`,
      repoName,
      isPullRequest ? "pull_request_opened" : "issue_opened",
      createdAt,
      title,
      context.profile,
      { number: item.number ?? null },
    ),
  );

  const mergedAt = asString(item.pull_request?.merged_at);
  if (isPullRequest && mergedAt && isWithinYear(mergedAt, context.year)) {
    events.push(
      baseEvent(
        `pr-merged:${id}`,
        repoName,
        "pull_request_merged",
        mergedAt,
        title,
        context.profile,
        { number: item.number ?? null },
      ),
    );
  }

  return events;
}

/** Convert one historical search commit into a `commit_push` event. */
export function normalizeHistoricalCommit(
  item: RawSearchCommitItem,
  context: EventContext,
): ActivityEvent | null {
  const sha = asString(item.sha);
  const occurredAt = asString(item.commit?.author?.date);
  if (!sha || !occurredAt || !isWithinYear(occurredAt, context.year)) return null;

  const repoName = asString(item.repository?.full_name);
  const message = firstLine(asString(item.commit?.message));
  const event = baseEvent(
    `commit:${sha}`,
    repoName,
    "commit_push",
    occurredAt,
    message,
    context.profile,
  );
  event.commitCount = 1;

  const authorName = asString(item.commit?.author?.name);
  const authorLogin = asString(item.author?.login);
  const collaborators = new Set<string>();
  if (authorName) collaborators.add(authorName);
  if (authorLogin) collaborators.add(authorLogin);
  collaborators.delete(context.profile.login);
  if (context.profile.displayName) collaborators.delete(context.profile.displayName);
  event.collaborators = [...collaborators].sort();
  return event;
}

/**
 * Convert one repository record into a `repository_created` event when it was
 * created inside the target year. Carries the primary language in metadata.
 */
export function normalizeHistoricalRepo(
  repo: RawRepo,
  context: EventContext,
): ActivityEvent | null {
  const createdAt = asString(repo.created_at);
  const id = typeof repo.id === "number" ? String(repo.id) : null;
  const repoName = asString(repo.full_name);
  if (!createdAt || !id || !repoName || !isWithinYear(createdAt, context.year)) return null;

  const language = asString(repo.language);
  return baseEvent(
    `repo:${id}`,
    repoName,
    "repository_created",
    createdAt,
    "Created repository",
    context.profile,
    language ? { language } : {},
  );
}
