import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy — Shiplight",
  description: "How Shiplight handles public GitHub data and recap persistence.",
};

export default function PrivacyPage() {
  return (
    <main id="main-content" className="content">
      <p className="eyebrow">Privacy</p>
      <h1>Public data, minimal retention</h1>
      <p className="lede">
        Shiplight uses public GitHub activity. It does not request private repository access and its
        core experience does not require an account, wallet, transaction, or chain.
      </p>
      <ul className="content-list">
        <li>Only public GitHub profile and event data is used.</li>
        <li>Derived recap summaries are used to render the story.</li>
        <li>AI receives facts and evidence, never raw secrets or private data.</li>
        <li>Public recap URLs are readable without an account.</li>
      </ul>
      <p className="form-note">
        Shiplight does not perform private-repository ingestion in this release.
      </p>
    </main>
  );
}
