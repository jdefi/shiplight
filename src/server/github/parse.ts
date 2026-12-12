/**
 * Parse a GitHub login or a GitHub profile URL into a canonical login.
 * Accepts "octocat", "https://github.com/octocat", "github.com/octocat",
 * and trailing slashes or query strings. Returns null for invalid input.
 */
export function parseGithubLogin(input: string): string | null {
  if (typeof input !== "string") return null;
  let value = input.trim();
  if (value.length === 0) return null;

  if (value.includes("/")) {
    try {
      const url = new URL(value.startsWith("http") ? value : `https://${value}`);
      if (url.hostname !== "github.com" && url.hostname !== "www.github.com") return null;
      const segment = url.pathname.split("/").filter(Boolean)[0];
      if (!segment) return null;
      value = segment;
    } catch {
      return null;
    }
  }

  value = value.replace(/^@/, "");
  return /^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(value) ? value.toLowerCase() : null;
}
