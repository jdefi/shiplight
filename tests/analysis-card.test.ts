import { describe, expect, it } from "vitest";
import { deriveArchetype, makeCardCode, renderShipCard } from "@/server/recap/card";
import { analyzeEvents, fallbackBeats } from "@/server/analysis/analyze";
import type { ActivityEvent, RecapPayload } from "@shared/recap";

const events: ActivityEvent[] = [
  {
    source: "github",
    externalId: "1",
    repoName: "octocat/hello-world",
    eventType: "commit_push",
    occurredAt: "2026-01-01T00:00:00Z",
    title: "Start the year",
    commitCount: 1,
    collaborators: [],
    metadata: {},
  },
  {
    source: "github",
    externalId: "2",
    repoName: "octocat/hello-world",
    eventType: "pull_request_merged",
    occurredAt: "2026-01-02T00:00:00Z",
    title: "Merge work",
    commitCount: null,
    collaborators: ["Riverside", "Helper"],
    metadata: {},
  },
];

function payload(summary = analyzeEvents(events)): RecapPayload {
  return {
    recapId: "11111111-2222-3333-4444-555555555555",
    shareSlug: "abc123",
    githubLogin: "octocat",
    year: 2026,
    status: "ready",
    headline: "A year of momentum",
    narrative: "Grounded summary.",
    summary,
    beats: fallbackBeats(summary, "octocat", 2026),
    error: null,
  };
}

describe("deterministic analysis", () => {
  it("derives stats, streaks, and collaborator patterns from typed events", () => {
    const summary = analyzeEvents(events);
    expect(summary.totalEvents).toBe(2);
    expect(summary.activeDays).toBe(2);
    expect(summary.currentStreak).toBeGreaterThanOrEqual(0);
    expect(summary.topRepositories).toEqual(["octocat/hello-world"]);
    expect(summary.collaborators).toEqual(["Helper", "Riverside"]);
  });

  it("produces zero-state fallback beats for sparse profiles", () => {
    const beats = fallbackBeats(analyzeEvents([]), "quietdev", 2026);
    expect(beats.length).toBeGreaterThanOrEqual(2);
    expect(beats[0]?.chapter).toBe("A Quiet Signal");
  });
});

describe("ship card", () => {
  it("chooses a deterministic archetype and stable card code", () => {
    const recap = payload();
    expect(deriveArchetype(recap.summary, recap.year).archetype).toBe("The Collaborator");
    expect(makeCardCode(recap)).toMatch(/^SL-2026-[0-9A-F]{8}$/);
    expect(makeCardCode(recap)).toBe(makeCardCode(payload()));
  });

  it("escapes user-controlled text in SVG output", () => {
    const recap = { ...payload(), githubLogin: '<script>alert("x")</script>' };
    const render = renderShipCard(recap);
    expect(render.svg).toContain("&lt;script&gt;");
    expect(render.svg).not.toContain("<script>");
  });
});
