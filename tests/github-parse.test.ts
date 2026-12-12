import { describe, expect, it } from "vitest";
import { parseGithubLogin } from "@/server/github/parse";

describe("parseGithubLogin", () => {
  it("accepts plain logins", () => {
    expect(parseGithubLogin("octocat")).toBe("octocat");
    expect(parseGithubLogin("Octo-Cat1")).toBe("octo-cat1");
  });

  it("accepts profile URLs", () => {
    expect(parseGithubLogin("https://github.com/octocat")).toBe("octocat");
    expect(parseGithubLogin("github.com/octocat/")).toBe("octocat");
    expect(parseGithubLogin("https://www.github.com/octocat?tab=repos")).toBe("octocat");
    expect(parseGithubLogin("@octocat")).toBe("octocat");
  });

  it("rejects invalid input", () => {
    expect(parseGithubLogin("")).toBeNull();
    expect(parseGithubLogin("bad login")).toBeNull();
    expect(parseGithubLogin("https://gitlab.com/octocat")).toBeNull();
    expect(parseGithubLogin("-leading-dash")).toBeNull();
    expect(parseGithubLogin("https://github.com/")).toBeNull();
  });
});
