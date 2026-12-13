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

    // Check if the client requests PNG format
    const url = new URL(_request.url);
    const format = url.searchParams.get("format");

    if (format === "png") {
      try {
        // Use sharp to convert SVG → PNG
        const { default: sharp } = await import("sharp");
        const pngBuffer = await sharp(Buffer.from(render.svg))
          .resize(2000, 1240)
          .png({ quality: 90 })
          .toBuffer();
        return new Response(new Uint8Array(pngBuffer), {
          headers: {
            "content-type": "image/png",
            "content-disposition": `attachment; filename="${render.cardCode}.png"`,
            "cache-control": "public, max-age=300",
          },
        });
      } catch (error) {
        // Never mask a failed PNG conversion as SVG; report it honestly.
        console.error("PNG conversion failed:", error);
        return Response.json(
          {
            error: {
              code: "generation_failed",
              message: "PNG conversion failed. Try downloading the SVG instead.",
              retryable: true,
            },
          },
          { status: 500 },
        );
      }
    }

    return new Response(render.svg, {
      headers: {
        "content-type": "image/svg+xml; charset=utf-8",
        "content-disposition": `attachment; filename="${render.cardCode}.svg"`,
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
