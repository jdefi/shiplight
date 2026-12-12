import { getRecapRepository, toRecapPayload } from "@/server/db/repository";
import { RecapGenerationError } from "@/server/recap/generate";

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

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  try {
    const repository = getRecapRepository();
    const record = await repository.getBySlug(slug);
    if (!record) {
      return Response.json(
        { error: { code: "invalid_request", message: "Recap not found", retryable: false } },
        { status: 404 },
      );
    }
    return Response.json({ recap: toRecapPayload(record) });
  } catch (error) {
    return mapRecapError(error);
  }
}
