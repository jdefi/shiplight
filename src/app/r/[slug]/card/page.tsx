import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import type { RecapPayload } from "@shared/recap";
import { getRecapRepository, toRecapPayload } from "@/server/db/repository";
import { renderShipCard } from "@/server/recap/card";
import { AddToCardsButton } from "./AddToCardsButton";
import { DownloadPngButton } from "./DownloadPngButton";
import { ShareButtons } from "@/app/ShareButtons";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your Ship Card — Shiplight",
  description: "A personalized, non-Web3 keepsake from your Shiplight recap.",
};

export default async function ShipCardPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let recap: RecapPayload | null = null;
  try {
    const record = await getRecapRepository().getBySlug(slug);
    if (record?.status === "ready") recap = toRecapPayload(record);
  } catch {
    recap = null;
  }

  if (!recap) {
    return (
      <main id="main-content" className="content">
        <p className="eyebrow">Ship Card</p>
        <h1>Card unavailable</h1>
        <p className="lede">Return to the recap to try again.</p>
        <Link href={"/r/" + slug} className="quiet-link">
          ← Back to recap
        </Link>
      </main>
    );
  }

  const render = renderShipCard(recap);

  return (
    <main id="main-content" className="content card-page">
      <p className="eyebrow">Your Ship Card · {recap.year}</p>
      <h1>The light you left behind</h1>
      <p className="lede">
        A small keepsake from {recap.githubLogin}&apos;s year of building. No account or payment
        required.
      </p>

      <div className="share-row">
        <Link className="quiet-link" href={"/r/" + recap.shareSlug}>
          ← Back to recap
        </Link>
        <DownloadPngButton
          svgUrl={"/api/recaps/" + recap.shareSlug + "/card"}
          fileName={render.cardCode}
        />
        <Link className="button" href={"/api/recaps/" + recap.shareSlug + "/card"} download>
          Download SVG
        </Link>
      </div>

      <ShareButtons
        path={`/r/${recap.shareSlug}/card`}
        text={`My Shiplight Ship Card — ${render.archetype} · @${recap.githubLogin} ${recap.year}:`}
      />

      <div className="card-actions">
        {/* Server-rendered card image */}
        <Image
          className="card-display"
          src={"/api/recaps/" + recap.shareSlug + "/card"}
          alt={"Ship Card for @" + recap.githubLogin}
          width={1000}
          height={620}
          unoptimized
        />

        {/* Add to my cards button (client-side localStorage) */}
        <AddToCardsButton
          card={{
            cardCode: render.cardCode,
            shareSlug: recap.shareSlug,
            title: render.title,
            archetype: render.archetype,
            year: recap.year,
            login: recap.githubLogin,
            createdAt: new Date().toISOString(),
          }}
        />
      </div>
    </main>
  );
}
