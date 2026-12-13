"use client";

import { useState, useSyncExternalStore } from "react";

interface ShareButtonsProps {
  /** Path of the page being shared, e.g. `/r/abc123` or `/r/abc123/card`. */
  path: string;
  /** Pre-filled share text (network-specific truncation applied in the URLs). */
  text: string;
}

/**
 * Social share links for a recap/card page. Opens each network's official
 * share dialog in a new tab (`window.open` with fixed popup dimensions);
 * includes a Copy-link button and the native Web Share API when available.
 * No tracking pixels, no third-party scripts.
 */
/** True only on the client after hydration (safe for SSR, cached snapshot). */
function subscribeNoop() {
  return () => {};
}

export function ShareButtons({ path, text }: ShareButtonsProps) {
  const [copied, setCopied] = useState(false);
  const hydrated = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );
  const url = hydrated ? `${window.location.origin}${path}` : "";
  const canNativeShare =
    hydrated && typeof navigator !== "undefined" && typeof navigator.share === "function";

  function openShareDialog(shareUrl: string) {
    window.open(shareUrl, "shiplight-share", "noopener,noreferrer,width=640,height=560");
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  async function nativeShare() {
    try {
      await navigator.share({ title: "Shiplight", text, url });
    } catch {
      // User cancelled or share unsupported — nothing to do.
    }
  }

  const encodedUrl = encodeURIComponent(url);
  const encodedText = encodeURIComponent(text);

  const networks: Array<{ label: string; href: string }> = [
    {
      label: "X",
      href: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
    },
    {
      label: "Facebook",
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
    },
    {
      label: "Telegram",
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
    },
    {
      label: "WhatsApp",
      href: `https://wa.me/?text=${encodedText}%20${encodedUrl}`,
    },
    {
      label: "LinkedIn",
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
    },
    {
      label: "Email",
      href: `mailto:?subject=${encodeURIComponent("My Shiplight recap")}&body=${encodedText}%0A%0A${encodedUrl}`,
    },
  ];

  if (!url) return null;

  return (
    <div className="share-buttons" aria-label="Share">
      <span className="share-buttons-label">Share:</span>
      {networks.map((network) => (
        <button
          key={network.label}
          type="button"
          className="share-chip"
          onClick={() => openShareDialog(network.href)}
        >
          {network.label}
        </button>
      ))}
      <button type="button" className="share-chip" onClick={copyLink} aria-live="polite">
        {copied ? "Link copied ✓" : "Copy link"}
      </button>
      {canNativeShare && (
        <button type="button" className="share-chip" onClick={nativeShare}>
          More…
        </button>
      )}
    </div>
  );
}
