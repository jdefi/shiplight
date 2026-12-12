"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export function GenerateClient({ login, year }: { login: string; year: number }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const response = await fetch("/api/recaps", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ githubLogin: login, year }),
        });
        const payload: unknown = await response.json();
        if (!response.ok) {
          const message =
            payload && typeof payload === "object" && "error" in payload
              ? String((payload as { error?: { message?: string } }).error?.message)
              : `Generation failed (${response.status})`;
          throw new Error(message);
        }
        const slug = (payload as { shareSlug?: string }).shareSlug;
        if (!slug) throw new Error("Generation did not return a recap link.");
        if (!cancelled) router.replace(`/r/${slug}`);
      } catch (caught) {
        if (!cancelled) setError(caught instanceof Error ? caught.message : String(caught));
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [login, year, router, attempt]);

  if (error) {
    return (
      <main id="main-content" className="generate">
        <p className="eyebrow">Signal interrupted</p>
        <h1>We could not finish that recap</h1>
        <p className="lede">{error}</p>
        <button
          className="button"
          type="button"
          onClick={() => {
            setError(null);
            setAttempt((count) => count + 1);
          }}
        >
          Try again
        </button>
        <p>
          <Link className="quiet-link" href="/">
            Start over
          </Link>
        </p>
      </main>
    );
  }

  return (
    <main id="main-content" className="generate" aria-live="polite">
      <p className="eyebrow">Reading the signal</p>
      <h1>Lighting your year</h1>
      <p className="lede">
        Collecting public activity for <strong>{login}</strong>, calculating verified statistics,
        and writing your grounded story. This usually takes a few moments.
      </p>
      <div className="progress-track" role="status">
        <span className="progress-beam" />
      </div>
    </main>
  );
}
