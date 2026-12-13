"use client";

import { useState } from "react";

interface DownloadPngButtonProps {
  /** URL of the SVG card image. */
  svgUrl: string;
  /** Filename (without extension) for the downloaded PNG. */
  fileName: string;
  width?: number;
  height?: number;
}

/**
 * Downloads the Ship Card as a PNG by rasterizing the SVG in the browser:
 * SVG → Image → canvas → PNG blob. This works in any hosting environment,
 * unlike server-side conversion which can fail if native binaries are not
 * bundled into the serverless function.
 */
export function DownloadPngButton({
  svgUrl,
  fileName,
  width = 1000,
  height = 620,
}: DownloadPngButtonProps) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function handleDownload() {
    setBusy(true);
    setFailed(false);
    try {
      const response = await fetch(svgUrl);
      if (!response.ok) throw new Error(`Card request failed (${response.status})`);
      const svgText = await response.text();

      const svgBlob = new Blob([svgText], { type: "image/svg+xml;charset=utf-8" });
      const objectUrl = URL.createObjectURL(svgBlob);
      try {
        const image = await new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = () => reject(new Error("Could not load the card image."));
          img.src = objectUrl;
        });

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Canvas is not available in this browser.");
        context.drawImage(image, 0, 0, width, height);

        const pngBlob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, "image/png"),
        );
        if (!pngBlob) throw new Error("PNG rendering failed.");

        const downloadUrl = URL.createObjectURL(pngBlob);
        const link = document.createElement("a");
        link.href = downloadUrl;
        link.download = `${fileName}.png`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(downloadUrl);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <span>
      <button type="button" className="button" onClick={handleDownload} disabled={busy}>
        {busy ? "Preparing PNG…" : "Download PNG"}
      </button>
      {failed && (
        <span role="alert" className="inline-error">
          {" "}
          PNG download failed — try Download SVG instead.
        </span>
      )}
    </span>
  );
}
