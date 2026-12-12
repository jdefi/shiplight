import type { IngestedProfile } from "@shared/recap";

export class GitHubRateLimitError extends Error {
  readonly retryable = true as const;
  readonly code = "rate_limited" as const;
  /** Epoch seconds after which the rate limit window resets. */
  readonly resumeAt: number;

  constructor(resumeAt: number) {
    super(`GitHub rate limit exceeded; resets at epoch ${resumeAt}`);
    this.name = "GitHubRateLimitError";
    this.resumeAt = resumeAt;
  }
}

export class GitHubNotFoundError extends Error {
  readonly retryable = false as const;
  readonly code = "github_not_found" as const;

  constructor(login: string) {
    super(`GitHub profile not found: ${login}`);
    this.name = "GitHubNotFoundError";
  }
}

export class GitHubUnavailableError extends Error {
  readonly retryable = true as const;
  readonly code = "github_unavailable" as const;

  constructor(status: number) {
    super(`GitHub API unavailable (status ${status})`);
    this.name = "GitHubUnavailableError";
  }
}

export interface GitHubClientOptions {
  /** Injectable fetch for tests. Defaults to globalThis.fetch. */
  fetchImpl?: typeof fetch;
  baseUrl?: string;
  /** Optional token; raises the public rate limit. Never logged. */
  token?: string | undefined;
  pageSize?: number;
}

interface RawProfile {
  id?: number;
  login?: string;
  avatar_url?: string;
  name?: string | null;
}

interface RawEvent {
  id?: string;
  type?: string;
  created_at?: string;
  repo?: { name?: string };
  actor?: { login?: string };
  payload?: Record<string, unknown>;
}

export interface RawEventPage {
  events: RawEvent[];
  /** Page number of the next page, or null when exhausted. */
  nextPage: number | null;
}

const API_VERSION = "2022-11-28";

export class GitHubClient {
  private readonly fetchImpl: typeof fetch;
  private readonly baseUrl: string;
  private readonly token: string | undefined;
  private readonly pageSize: number;

  constructor(options: GitHubClientOptions = {}) {
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch;
    this.baseUrl = (options.baseUrl ?? "https://api.github.com").replace(/\/$/, "");
    this.token = options.token;
    this.pageSize = options.pageSize ?? 100;
  }

  private async request(path: string): Promise<Response> {
    const headers: Record<string, string> = {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": API_VERSION,
      "User-Agent": "shiplight",
    };
    if (this.token) headers.Authorization = `Bearer ${this.token}`;

    const response = await this.fetchImpl(`${this.baseUrl}${path}`, { headers });
    if (response.status === 404) {
      const login = path.split("/")[2] ?? "";
      throw new GitHubNotFoundError(login);
    }
    const remaining = response.headers.get("x-ratelimit-remaining");
    if ((response.status === 403 || response.status === 429) && remaining === "0") {
      const resetHeader = response.headers.get("x-ratelimit-reset");
      const resumeAt = resetHeader
        ? Number.parseInt(resetHeader, 10)
        : Math.floor(Date.now() / 1000) + 60;
      throw new GitHubRateLimitError(
        Number.isFinite(resumeAt) ? resumeAt : Math.floor(Date.now() / 1000) + 60,
      );
    }
    if (response.status === 403 || response.status === 429) {
      throw new GitHubRateLimitError(Math.floor(Date.now() / 1000) + 60);
    }
    if (!response.ok) {
      throw new GitHubUnavailableError(response.status);
    }
    return response;
  }

  async fetchProfile(login: string): Promise<IngestedProfile> {
    const response = await this.request(`/users/${encodeURIComponent(login)}`);
    const raw = (await response.json()) as RawProfile;
    if (!raw || typeof raw.login !== "string") {
      throw new GitHubNotFoundError(login);
    }
    return {
      login: raw.login.toLowerCase(),
      githubId: typeof raw.id === "number" ? raw.id : null,
      avatarUrl: typeof raw.avatar_url === "string" ? raw.avatar_url : null,
      displayName: typeof raw.name === "string" && raw.name.length > 0 ? raw.name : null,
    };
  }

  /**
   * Fetch one page of public events for a login. Returns the raw events plus
   * the next page number, or null when there are no more pages.
   */
  async fetchEventsPage(login: string, page: number): Promise<RawEventPage> {
    const response = await this.request(
      `/users/${encodeURIComponent(login)}/events/public?per_page=${this.pageSize}&page=${page}`,
    );
    const raw = (await response.json()) as RawEvent[];
    const events = Array.isArray(raw) ? raw : [];
    if (events.length < this.pageSize || page >= 10) {
      return { events, nextPage: null };
    }
    return { events, nextPage: page + 1 };
  }
}

export type { RawEvent };
