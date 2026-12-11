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
          <span className="edition">Unwrapped 2026</span>
        </header>
        {children}
      </body>
    </html>
  );
}
