import { describe, expect, it } from "vitest";
import health from "../netlify/functions/health";

describe("health endpoint", () => {
  it("returns a healthy JSON response for GET requests", async () => {
    const response = await health(new Request("https://shiplight.test/api/health"));

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toMatchObject({
      status: "ok",
      service: "shiplight",
    });
  });

  it("rejects unsupported methods", async () => {
    const response = await health(
      new Request("https://shiplight.test/api/health", { method: "POST" }),
    );

    expect(response.status).toBe(405);
    expect(response.headers.get("allow")).toBe("GET, HEAD");
  });
});
