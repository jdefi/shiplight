import type { Config } from "@netlify/functions";
import type { HealthResponse } from "../../shared/recap";

const health = async (request: Request): Promise<Response> => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return Response.json(
      { error: { code: "method_not_allowed", message: "Use GET or HEAD." } },
      { status: 405, headers: { Allow: "GET, HEAD" } },
    );
  }

  const body: HealthResponse = {
    status: "ok",
    service: "shiplight",
    version: process.env.npm_package_version ?? "0.2.0",
    timestamp: new Date().toISOString(),
  };

  return Response.json(body, {
    headers: { "Cache-Control": "no-store" },
  });
};

export default health;

export const config: Config = { path: "/api/health" };
