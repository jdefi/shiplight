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
