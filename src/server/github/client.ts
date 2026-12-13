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

export interface RawRepo {
  id?: number;
  full_name?: string;
  created_at?: string;
  language?: string | null;
  html_url?: string;
}

export interface RawSearchIssueItem {
  id?: number;
  number?: number;
  title?: string;
  created_at?: string;
  closed_at?: string | null;
  state?: string;
  pull_request?: { merged_at?: string | null } | null;
  repository_url?: string;
  html_url?: string;
  user?: { login?: string };
}

export interface RawSearchCommitItem {
  sha?: string;
  html_url?: string;
  commit?: {
    message?: string;
    author?: { date?: string; name?: string; email?: string } | null;
  };
  author?: { login?: string } | null;
  repository?: { full_name?: string } | null;
}

export interface RawRepoPage {
  repos: RawRepo[];
  nextPage: number | null;
}

export interface RawSearchPage<T> {
  items: T[];
  nextPage: number | null;
  totalCount: number;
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

  /**
   * Fetch one page of a user's public repositories (newest first). Historical
   * data: repos persist with `created_at`, unlike the 90-day events window.
   */
  async fetchReposPage(login: string, page: number): Promise<RawRepoPage> {
    const response = await this.request(
      `/users/${encodeURIComponent(login)}/repos?type=owner&sort=created&direction=desc&per_page=${this.pageSize}&page=${page}`,
    );
    const raw = (await response.json()) as RawRepo[];
    const repos = Array.isArray(raw) ? raw : [];
    if (repos.length < this.pageSize || page >= 10) {
      return { repos, nextPage: null };
    }
    return { repos, nextPage: page + 1 };
  }

  /**
   * Search issues and pull requests authored by a login within a date range
   * (`YYYY-MM-DD..YYYY-MM-DD`). Historical: survives beyond the events window.
   */
  async fetchIssueSearchPage(
    login: string,
    from: string,
    to: string,
    page: number,
  ): Promise<RawSearchPage<RawSearchIssueItem>> {
    const query = `author:${login} created:${from}..${to}`;
    const response = await this.request(
      `/search/issues?q=${encodeURIComponent(query)}&sort=created&order=asc&per_page=${this.pageSize}&page=${page}`,
    );
    const raw = (await response.json()) as {
      total_count?: number;
      items?: RawSearchIssueItem[];
    };
    const items = Array.isArray(raw.items) ? raw.items : [];
    const totalCount = typeof raw.total_count === "number" ? raw.total_count : items.length;
    const fetched = page * this.pageSize;
    const nextPage =
      items.length === this.pageSize && fetched < Math.min(totalCount, 1000) && page < 10
        ? page + 1
        : null;
    return { items, nextPage, totalCount };
  }

  /**
   * Search commits authored by a login within a date range. Historical:
   * commits persist in repositories, unlike the 90-day events window.
   */
  async fetchCommitSearchPage(
    login: string,
    from: string,
    to: string,
    page: number,
  ): Promise<RawSearchPage<RawSearchCommitItem>> {
    const query = `author:${login} author-date:${from}..${to}`;
    const response = await this.request(
      `/search/commits?q=${encodeURIComponent(query)}&sort=author-date&order=asc&per_page=${this.pageSize}&page=${page}`,
    );
    const raw = (await response.json()) as {
      total_count?: number;
      items?: RawSearchCommitItem[];
    };
    const items = Array.isArray(raw.items) ? raw.items : [];
    const totalCount = typeof raw.total_count === "number" ? raw.total_count : items.length;
    const fetched = page * this.pageSize;
    const nextPage =
      items.length === this.pageSize && fetched < Math.min(totalCount, 1000) && page < 10
        ? page + 1
        : null;
    return { items, nextPage, totalCount };
  }
}

export type { RawEvent };
