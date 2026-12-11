import { describe, expect, it } from "vitest";
import { isCreateRecapRequest, isRecapStatus } from "@shared/recap";

describe("recap contract", () => {
  it("accepts a valid GitHub login and year", () => {
    expect(isCreateRecapRequest({ githubLogin: "octocat", year: 2026 })).toBe(true);
  });

  it("rejects malformed requests", () => {
    expect(isCreateRecapRequest({ githubLogin: "octocat", year: "2026" })).toBe(false);
    expect(isCreateRecapRequest({ githubLogin: "bad login", year: 2026 })).toBe(false);
    expect(isCreateRecapRequest({ githubLogin: "octocat", year: 2007 })).toBe(false);
    expect(isCreateRecapRequest(null)).toBe(false);
  });

  it("recognizes supported recap statuses", () => {
    expect(isRecapStatus("processing")).toBe(true);
    expect(isRecapStatus("ready")).toBe(true);
    expect(isRecapStatus("failed")).toBe(true);
    expect(isRecapStatus("unknown")).toBe(false);
  });
});
