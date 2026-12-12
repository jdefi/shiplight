import { describe, expect, it } from "vitest";
import type { RawEvent } from "@/server/github/client";
import { normalizeEventPage } from "@/server/github/normalize";
import type { IngestedProfile } from "@shared/recap";
import page1 from "./fixtures/github-events-page1.json";
import page2 from "./fixtures/github-events-page2.json";

const profile: IngestedProfile = {
  login: "octocat",
  githubId: 583231,
  avatarUrl: null,
  displayName: "The Octocat",
};

describe("normalizeEventPage", () => {
  it("normalizes supported events and drops out-of-year items", () => {
    const events = normalizeEventPage(page1 as RawEvent[], { profile, year: 2026 });

    // 5 raw events; "IssuesEvent" from 2025 is dropped by the year filter.
    expect(events).toHaveLength(4);
    expect(events.map((event) => event.eventType)).toEqual([
      "commit_push",
      "pull_request_merged",
      "star",
      "fork",
    ]);
  });

  it("extracts commit counts, titles, and co-authors", () => {
    const [push, pr, star] = normalizeEventPage(page1 as RawEvent[], { profile, year: 2026 });

    expect(push?.commitCount).toBe(2);
    expect(push?.title).toBe("Add feature");
    expect(push?.collaborators).toEqual(["Riverside"]);
    expect(pr?.title).toBe("Merge spring cleanup");
    expect(star?.repoName).toBe("torvalds/linux");
    expect(star?.commitCount).toBeNull();
  });

  it("keeps idempotency keys stable", () => {
    const events = normalizeEventPage(page1 as RawEvent[], { profile, year: 2026 });
    expect(events.map((event) => event.externalId)).toEqual(["1", "2", "4", "5"]);
  });

  it("normalizes page two event types", () => {
    const events = normalizeEventPage(page2 as RawEvent[], { profile, year: 2026 });
    expect(events.map((event) => event.eventType)).toEqual([
      "release",
      "issue_comment",
      "wiki_edit",
    ]);
  });
});
