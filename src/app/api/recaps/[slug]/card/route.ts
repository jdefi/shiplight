import { getRecapRepository, toRecapPayload } from "@/server/db/repository";
import { renderShipCard } from "@/server/recap/card";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    const repository = getRecapRepository();
    const record = await repository.getBySlug(slug);
    if (!record || record.status !== "ready") {
      return Response.json(
        { error: { code: "invalid_request", message: "Recap not found", retryable: false } },
        { status: 404 },
      );
    }
    const render = renderShipCard(toRecapPayload(record));
    return new Response(render.svg, {
      headers: {
        "content-type": "image/svg+xml; charset=utf-8",
        "content-disposition": `inline; filename="${render.cardCode}.svg"`,
        "cache-control": "public, max-age=300",
      },
    });
  } catch {
    return Response.json(
      { error: { code: "generation_failed", message: "Card rendering failed.", retryable: true } },
      { status: 500 },
    );
  }
}
