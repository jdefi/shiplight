import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Credits — Shiplight",
  description: "Credits and acknowledgements for Shiplight.",
};

export default function CreditsPage() {
  return (
    <main id="main-content" className="content">
      <p className="eyebrow">Credits</p>
      <h1>Names behind the light</h1>
      <p className="lede">
        Shiplight is a Netlify Unwrapped 2026 Week 2 entry, built with public GitHub data, Netlify
        AI Gateway, and Netlify Database.
      </p>
      <ul className="content-list">
        <li>Netlify — AI Gateway and Database</li>
        <li>GitHub — public GitHub and event data</li>
        <li>Shiplight — deterministic analysis and personal storytelling</li>
      </ul>
      <p className="form-note">
        The Ship Card is an optional non-Web3 keepsake — no wallet, token, transaction, gas, or
        chain.
      </p>
    </main>
  );
}
