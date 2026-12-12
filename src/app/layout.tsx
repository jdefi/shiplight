import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Shiplight — The light you left behind",
  description: "A personalized year-in-review for builders.",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <header className="site-header">
          <Link className="wordmark" href="/" aria-label="Shiplight home">
            <span className="wordmark-mark" aria-hidden="true" />
            Shiplight
          </Link>
          <nav className="main-nav" aria-label="Primary">
            <Link href="/">Home</Link>
            <Link href="/how-it-works">How it works</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/credits">Credits</Link>
          </nav>
          <span className="edition">Unwrapped 2026</span>
        </header>
        <div className="page-frame">{children}</div>
        <footer className="site-footer">
          <Link href="/how-it-works">How it works</Link>
          <span>© 2026 Shiplight</span>
          <Link href="/credits">Credits</Link>
        </footer>
      </body>
    </html>
  );
}
