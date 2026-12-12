import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "How Shiplight works — The light you left behind",
  description: "How public GitHub activity becomes a grounded Shiplight recap.",
};

export default function HowItWorksPage() {
  return (
    <main id="main-content" className="content">
      <p className="eyebrow">How it works</p>
      <h1>From public signal to personal story</h1>
      <p className="lede">
        Shiplight keeps deterministic facts separate from AI interpretation. It reads public GitHub
        activity, calculates verified statistics, and asks AI to turn those facts into a
        human-readable story — not to invent or change them.
      </p>
      <ol className="content-list">
        <li>
          <strong>Ingest.</strong> Public profile activity is normalized into typed events.
        </li>
        <li>
          <strong>Analyze.</strong> Active days, streaks, months, repos, and collaboration patterns
          are calculated deterministically.
        </li>
        <li>
          <strong>Narrate.</strong> Netlify AI Gateway interprets the facts and writes personalized
          chapters.
        </li>
        <li>
          <strong>Persist.</strong> Netlify Database stores the recap and shareable URL.
        </li>
        <li>
          <strong>Share.</strong> The recap and optional Ship Card remain available without an
          account.
        </li>
      </ol>
      <p className="form-note">
        <Link href="/">Create your own recap</Link>
      </p>
    </main>
  );
}
