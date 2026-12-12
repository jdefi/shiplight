export const RECAP_STATUSES = ["processing", "ready", "failed"] as const;
export type RecapStatus = (typeof RECAP_STATUSES)[number];

export const RECAP_ERROR_CODES = [
  "invalid_request",
  "github_unavailable",
  "github_not_found",
  "rate_limited",
  "database_unavailable",
  "generation_failed",
] as const;
export type RecapErrorCode = (typeof RECAP_ERROR_CODES)[number];

export interface CreateRecapRequest {
  githubLogin: string;
  year: number;
}

export interface CreateRecapResponse {
  recapId: string;
  status: RecapStatus;
  shareSlug: string;
}

export interface RecapErrorResponse {
  error: {
    code: RecapErrorCode;
    message: string;
    retryable: boolean;
  };
}

export interface ActivitySummary {
  totalEvents: number;
  activeDays: number;
  currentStreak: number;
  longestStreak: number;
  peakDay: string | null;
  activeMonths: number;
  topRepositories: string[];
  languages: Array<{ name: string; percentage: number }>;
  collaborators: string[];
}

export interface StoryBeat {
  chapter: string;
  title: string;
  body: string;
  facts: Record<string, string | number | boolean | null>;
}

export interface RecapPayload {
  recapId: string;
  shareSlug: string;
  githubLogin: string;
  year: number;
  status: RecapStatus;
  headline: string | null;
  narrative: string | null;
  summary: ActivitySummary;
  beats: StoryBeat[];
  error: RecapErrorResponse["error"] | null;
}

export interface GetRecapResponse {
  recap: RecapPayload;
}

export interface HealthResponse {
  status: "ok";
  service: "shiplight";
  version: string;
  timestamp: string;
}

export function isRecapStatus(value: unknown): value is RecapStatus {
  return typeof value === "string" && RECAP_STATUSES.some((status) => status === value);
}

export function isCreateRecapRequest(value: unknown): value is CreateRecapRequest {
  if (!value || typeof value !== "object") return false;
  const request = value as Record<string, unknown>;
  return (
    typeof request.githubLogin === "string" &&
    /^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(request.githubLogin) &&
    typeof request.year === "number" &&
    Number.isInteger(request.year) &&
    request.year >= 2008 &&
    request.year <= 2100
  );
}

/**
 * Normalized public GitHub activity. One record per source activity item,
 * identified by (source, externalId) so ingestion is idempotent.
 */
export type ActivityEventType =
  | "commit_push"
  | "pull_request_opened"
  | "pull_request_merged"
  | "pull_request_closed"
  | "pull_request_review"
  | "issue_opened"
  | "issue_closed"
  | "issue_comment"
  | "star"
  | "fork"
  | "release"
  | "repository_created"
  | "repository_made_public"
  | "wiki_edit";

export const ACTIVITY_EVENT_TYPES = [
  "commit_push",
  "pull_request_opened",
  "pull_request_merged",
  "pull_request_closed",
  "pull_request_review",
  "issue_opened",
  "issue_closed",
  "issue_comment",
  "star",
  "fork",
  "release",
  "repository_created",
  "repository_made_public",
  "wiki_edit",
] as const;

export interface ActivityEvent {
  source: string;
  /** Stable upstream identifier (for GitHub events: the event id). */
  externalId: string;
  repoName: string | null;
  eventType: ActivityEventType;
  occurredAt: string;
  title: string | null;
  /** Commit count for push events. */
  commitCount: number | null;
  /** Names of collaborators derived from the event payload, excluding the profile owner. */
  collaborators: string[];
  /** Arbitrary upstream details kept for evidence without duplicating large bodies. */
  metadata: Record<string, string | number | boolean | null>;
}

export interface IngestedProfile {
  login: string;
  githubId: number | null;
  avatarUrl: string | null;
  displayName: string | null;
}

export const INGESTION_STATE_STATUSES = ["complete", "incomplete", "error"] as const;
export type IngestionStateStatus = (typeof INGESTION_STATE_STATUSES)[number];

export interface IngestionState {
  login: string;
  year: number;
  status: IngestionStateStatus;
  /** Next GitHub events page to fetch, or null when finished. */
  nextPage: number | null;
  eventsIngested: number;
  lastError: {
    code: RecapErrorCode;
    message: string;
    retryable: boolean;
    /** Epoch seconds after which a rate-limited run may resume. */
    resumeAt: number | null;
  } | null;
  updatedAt: string;
}

export interface IngestionResult {
  state: IngestionState;
  profile: IngestedProfile;
}
