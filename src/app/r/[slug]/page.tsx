import Link from "next/link";
import type { RecapPayload } from "@shared/recap";
import { getRecapRepository, toRecapPayload } from "@/server/db/repository";
import { ShareButtons } from "@/app/ShareButtons";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return {
    title: `Shiplight recap · ${slug}`,
    openGraph: {
      title: "Shiplight — The light you left behind",
      description: "A personalized year-in-review for builders.",
      type: "website" as const,
    },
  };
}

function Chapter({ beat }: { beat: RecapPayload["beats"][number] }) {
  return (
    <section className="chapter">
      <p className="eyebrow">{beat.chapter}</p>
      <h2>{beat.title}</h2>
      <p>{beat.body}</p>
    </section>
  );
}

export default async function RecapPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let recap: RecapPayload | null = null;
  try {
    const repository = getRecapRepository();
    const record = await repository.getBySlug(slug);
    if (record?.status === "ready") recap = toRecapPayload(record);
  } catch {
    recap = null;
  }
  if (!recap) {
    return <p>Recap unavailable.</p>;
  }
  return (
    <main id="main-content" className="recap">
      <p className="eyebrow">Shiplight {recap.year}</p>
      <h1>{recap.headline ?? `@${recap.githubLogin}`}</h1>
      {recap.narrative ? <p className="lede">{recap.narrative}</p> : null}
      {recap.beats.map((beat) => (
        <Chapter key={beat.chapter} beat={beat} />
      ))}
      <div className="share-row">
        <Link className="button" href={`/r/${recap.shareSlug}/card`}>
          View Ship Card
        </Link>
      </div>
      <ShareButtons
        path={`/r/${recap.shareSlug}`}
        text={`My ${recap.year} on GitHub — ${recap.summary.activeDays} active days, ${recap.summary.longestStreak}-day streak. Made with Shiplight:`}
      />
    </main>
  );
}
