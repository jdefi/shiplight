import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import type { RecapPayload } from "@shared/recap";
import { getRecapRepository, toRecapPayload } from "@/server/db/repository";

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
        <Link href={`/r/${slug}`} className="quiet-link">
          ← Back to recap
        </Link>
      </main>
    );
  }

  return (
    <main id="main-content" className="content card-page">
      <p className="eyebrow">Your Ship Card · {recap.year}</p>
      <h1>The light you left behind</h1>
      <p className="lede">
        A small keepsake from {recap.githubLogin}&apos;s year of building. No account, wallet,
        transaction, gas, or chain.
      </p>
      <div className="share-row">
        <Link className="quiet-link" href={`/r/${recap.shareSlug}`}>
          ← Back to recap
        </Link>
        <Link className="button" href={`/api/recaps/${recap.shareSlug}/card`} download>
          Download SVG
        </Link>
      </div>
      <Image
        className="card-display"
        src={`/api/recaps/${recap.shareSlug}/card`}
        alt={`Ship Card for @${recap.githubLogin}`}
        width={1000}
        height={620}
        unoptimized
      />
    </main>
  );
}
