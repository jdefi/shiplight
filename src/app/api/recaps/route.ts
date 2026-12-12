import { isCreateRecapRequest } from "@shared/recap";
import { createRecap, RecapGenerationError } from "@/server/recap/generate";

function badRequest(message: string): Response {
  return Response.json(
    { error: { code: "invalid_request", message, retryable: false } },
    { status: 400 },
  );
}

function mapRecapError(error: unknown): Response {
  if (error instanceof RecapGenerationError) {
    return Response.json(
      { error: { code: error.code, message: error.message, retryable: error.status >= 500 } },
      { status: error.status },
    );
  }
  return Response.json(
    { error: { code: "generation_failed", message: "Recap generation failed.", retryable: true } },
    { status: 500 },
  );
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badRequest("Request body must be JSON.");
  }
  if (!isCreateRecapRequest(body)) {
    return badRequest("Provide a valid GitHub username and year.");
  }
  try {
    const payload = await createRecap(body);
    return Response.json(payload, { status: 200 });
  } catch (error) {
    return mapRecapError(error);
  }
}
