import type { Metadata } from "next";

import GifMaker from "./_components/GifMaker";

export const metadata: Metadata = { title: "GIF Maker" };

export default function DashboardPage() {
  return (
    <main>
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">GIF Maker</h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          Upload a video or paste a link, trim it, crop it, and export a high-quality GIF.
        </p>
      </div>
      <GifMaker />
    </main>
  );
}
