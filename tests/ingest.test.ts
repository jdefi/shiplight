import { beforeEach, describe, expect, it, vi } from "vitest";
import { GitHubClient } from "@/server/github/client";
import { ingestProfileYear, InvalidLoginError } from "@/server/ingest/ingest";
import { InMemoryIngestionRepository } from "@/server/ingest/repository";
import profileFixture from "./fixtures/github-profile.json";
import page1 from "./fixtures/github-events-page1.json";
import page2 from "./fixtures/github-events-page2.json";

const profileBody = JSON.stringify(profileFixture);
const page1Body = JSON.stringify(page1);
const page2Body = JSON.stringify(page2);

/** A two-page GitHub API where the pages are deliberately shuffled (not sorted). */
function makeFetch() {
  return vi.fn(async (url: string) => {
    if (url.endsWith("/users/octocat")) {
      return new Response(profileBody, { headers: { "content-type": "application/json" } });
    }
    if (url.includes("page=1")) {
      return new Response(page1Body, { headers: { "content-type": "application/json" } });
    }
    if (url.includes("page=2")) {
      return new Response(page2Body, { headers: { "content-type": "application/json" } });
    }
    if (url.includes("page=3")) {
      return new Response("[]", { headers: { "content-type": "application/json" } });
    }
    throw new Error(`unexpected fetch: ${url}`);
  });
}

function makeClient(fetchImpl: ReturnType<typeof vi.fn>, pageSize = 5) {
  return new GitHubClient({
    fetchImpl: fetchImpl as unknown as typeof fetch,
    pageSize,
  });
}

let repository: InMemoryIngestionRepository;

beforeEach(() => {
  repository = new InMemoryIngestionRepository();
});

describe("ingestProfileYear", () => {
  it("ingests a full profile-year across shuffled pages", async () => {
    const fetchImpl = makeFetch();
    const result = await ingestProfileYear(
      { client: makeClient(fetchImpl), repository },
      { input: "octocat", year: 2026 },
    );

    expect(result.profile.login).toBe("octocat");
    expect(result.state.status).toBe("complete");
    expect(result.state.nextPage).toBeNull();
    expect(result.state.eventsIngested).toBe(7);
    expect(await repository.countEvents("octocat", 2026)).toBe(7);
    expect(await repository.countEvents("octocat", 2025)).toBe(0);
  });

  it("is idempotent: re-running does not duplicate events", async () => {
    const deps = { client: makeClient(makeFetch()), repository };
    await ingestProfileYear(deps, { input: "octocat", year: 2026 });
    const second = await ingestProfileYear(deps, { input: "octocat", year: 2026 });

    expect(second.state.status).toBe("complete");
    expect(second.state.eventsIngested).toBe(7);
    expect(await repository.countEvents("octocat", 2026)).toBe(7);
  });

  it("stores a resumable cursor when rate-limited and resumes without duplicates", async () => {
    const fetchImpl = vi.fn(async (url: string) => {
      if (url.endsWith("/users/octocat")) {
        return new Response(profileBody, { headers: { "content-type": "application/json" } });
      }
      if (url.includes("page=1")) {
        return new Response(page1Body, { headers: { "content-type": "application/json" } });
      }
      if (url.includes("page=2")) {
        return new Response("rate limited", {
          status: 403,
          headers: {
            "content-type": "text/plain",
            "x-ratelimit-remaining": "0",
            "x-ratelimit-reset": "1900000000",
          },
        });
      }
      if (url.includes("page=3")) {
        return new Response(page2Body, { headers: { "content-type": "application/json" } });
      }
      return new Response("[]", { headers: { "content-type": "application/json" } });
    });

    const deps = { client: makeClient(fetchImpl), repository };
    const first = await ingestProfileYear(deps, { input: "octocat", year: 2026 });

    expect(first.state.status).toBe("error");
    expect(first.state.lastError?.retryable).toBe(true);
    expect(first.state.nextPage).toBe(2);
    expect(first.state.lastError?.resumeAt).toBe(1900000000);
    expect(await repository.countEvents("octocat", 2026)).toBe(4);

    fetchImpl.mockImplementation(async (url: string) => {
      if (url.endsWith("/users/octocat")) {
        return new Response(profileBody, { headers: { "content-type": "application/json" } });
      }
      if (url.includes("page=2")) {
        return new Response(page2Body, { headers: { "content-type": "application/json" } });
      }
      return new Response("[]", { headers: { "content-type": "application/json" } });
    });

    const resumed = await ingestProfileYear(deps, {
      input: "octocat",
      year: 2026,
      resume: true,
    });

    expect(resumed.state.status).toBe("complete");
    expect(resumed.state.nextPage).toBeNull();
    expect(await repository.countEvents("octocat", 2026)).toBe(7);
  });

  it("produces a complete zero-event state for empty profiles", async () => {
    const fetchImpl = vi.fn(async (url: string) => {
      if (url.endsWith("/users/quietdev")) {
        return new Response(JSON.stringify({ id: 1, login: "quietdev", name: "Quiet Dev" }), {
          headers: { "content-type": "application/json" },
        });
      }
      return new Response("[]", { headers: { "content-type": "application/json" } });
    });

    const result = await ingestProfileYear(
      { client: makeClient(fetchImpl), repository },
      { input: "quietdev", year: 2026 },
    );

    expect(result.state.status).toBe("complete");
    expect(result.state.eventsIngested).toBe(0);
    expect(result.profile.displayName).toBe("Quiet Dev");
  });

  it("records a non-retryable state when the profile does not exist", async () => {
    const { GitHubNotFoundError } = await import("@/server/github/client");
    const fetchImpl = vi.fn(async () => new Response("Not Found", { status: 404 }));
    const deps = { client: makeClient(fetchImpl), repository };

    await expect(
      ingestProfileYear(deps, { input: "ghost-user", year: 2026 }),
    ).rejects.toBeInstanceOf(GitHubNotFoundError);

    const state = await repository.getState("ghost-user", 2026);
    expect(state?.status).toBe("error");
    expect(state?.lastError?.retryable).toBe(false);
    expect(state?.lastError?.code).toBe("github_not_found");
  });

  it("rejects invalid logins before any network call", async () => {
    const fetchImpl = vi.fn();
    await expect(
      ingestProfileYear(
        { client: makeClient(fetchImpl), repository },
        { input: "not a login!", year: 2026 },
      ),
    ).rejects.toBeInstanceOf(InvalidLoginError);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("sends the token header only when configured", async () => {
    const fetchImpl = makeFetch();
    await ingestProfileYear(
      {
        client: new GitHubClient({
          fetchImpl: fetchImpl as unknown as typeof fetch,
          pageSize: 5,
          token: "gh_test",
        }),
        repository,
      },
      { input: "octocat", year: 2026 },
    );

    const firstCall = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    const headers = firstCall[1].headers as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer gh_test");
    expect(headers["X-GitHub-Api-Version"]).toBe("2022-11-28");
  });
});
