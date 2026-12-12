import { isCreateRecapRequest, type RecapErrorCode, type RecapPayload } from "@shared/recap";
import { getRecapRepository, toRecapPayload, type RecapRecord } from "@/server/db/repository";
import { analyzeEvents, fallbackBeats } from "@/server/analysis/analyze";
import { generateStory, isGatewayConfigured } from "@/server/ai/gateway";
import { GitHubClient } from "@/server/github/client";
import { ingestProfileYear, InvalidLoginError } from "@/server/ingest/ingest";
import { InMemoryIngestionRepository } from "@/server/ingest/repository";
import { parseGithubLogin } from "@/server/github/parse";

export class RecapGenerationError extends Error {
  readonly code: RecapErrorCode;
  readonly status: number;

  constructor(code: RecapErrorCode, message: string, status: number) {
    super(message);
    this.name = "RecapGenerationError";
    this.code = code;
    this.status = status;
  }
}

export async function createRecap(input: {
  githubLogin: string;
  year: number;
}): Promise<{ recapId: string; status: RecapRecord["status"]; shareSlug: string }> {
  if (!isCreateRecapRequest(input)) {
    throw new RecapGenerationError(
      "invalid_request",
      "Provide a valid GitHub username and year.",
      400,
    );
  }
  const login = parseGithubLogin(input.githubLogin);
  if (!login) {
    throw new RecapGenerationError(
      "invalid_request",
      "That does not look like a GitHub username.",
      400,
    );
  }
  const repository = getRecapRepository();
  const existing = await repository.find(login, input.year);
  const record = existing ?? (await repository.create({ login, year: input.year }));

  try {
    const ingestionRepository = new InMemoryIngestionRepository();
    const client = new GitHubClient({ token: process.env.GITHUB_TOKEN });
    const ingestion = await ingestProfileYear(
      { client, repository: ingestionRepository },
      { input: login, year: input.year },
    );
    if (ingestion.state.status === "error") {
      const code = ingestion.state.lastError?.code ?? "github_unavailable";
      if (code === "github_not_found") {
        throw new RecapGenerationError(code, "GitHub profile not found.", 404);
      }
      if (code === "rate_limited") {
        throw new RecapGenerationError(code, "GitHub rate limit reached. Try again shortly.", 429);
      }
      throw new RecapGenerationError(
        "github_unavailable",
        "GitHub could not be reached. Try again.",
        503,
      );
    }

    const events = await ingestionRepository.listEvents(login, input.year);
    const summary = analyzeEvents(events);
    const evidence = events
      .filter((event) => event.title)
      .slice(0, 20)
      .map((event) => `${event.occurredAt} · ${event.repoName ?? "unknown"} · ${event.title}`);

    let headline: string | null = `${summary.activeDays} active days in ${input.year}`;
    let narrative: string | null = isGatewayConfigured()
      ? null
      : `A grounded recap generated from ${summary.totalEvents} verified public events.`;
    const fallback = fallbackBeats(summary, login, input.year);
    let beats = fallback;

    const story = await generateStory({ login, year: input.year, summary, evidence });
    if (story) {
      headline = story.headline;
      narrative = story.narrative;
      beats = story.beats.map((beat) => ({
        ...beat,
        facts: fallback.find((item) => item.chapter === beat.chapter)?.facts ?? {},
      }));
    }

    const generated: RecapRecord = {
      ...record,
      status: "ready",
      summary,
      headline,
      narrative,
      beats,
      errorCode: null,
      completedAt: new Date().toISOString(),
    };
    await repository.saveGenerated(generated);
    return { recapId: generated.recapId, status: generated.status, shareSlug: generated.shareSlug };
  } catch (error) {
    const code: RecapErrorCode =
      error instanceof RecapGenerationError
        ? error.code
        : error instanceof InvalidLoginError
          ? "invalid_request"
          : "generation_failed";
    await repository.markFailed(record.recapId, code);
    throw error;
  }
}

export function recapPayloadFromRecord(record: RecapRecord): RecapPayload {
  return toRecapPayload(record);
}
