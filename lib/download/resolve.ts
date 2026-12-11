import { OFFLINE_MESSAGE } from "./messages";

export type DirectFormat = { label: string; url: string };

export type ResolvedVideo = {
  platform: string;
  title: string;
  thumbnail: string | null;
  duration: number | null;
  formats: DirectFormat[];
};

const NO_VIDEO = "No video was found at this link.";

/** Asks /api/resolve (Vercel Python function) for direct MP4 links to a Facebook, Instagram or X video. */
export async function resolveVideo(
  url: string,
  fetcher: typeof fetch = fetch,
): Promise<ResolvedVideo> {
  let response: Response;
  let data: Partial<ResolvedVideo> & { error?: string };
  try {
    response = await fetcher(
      `/api/resolve?url=${encodeURIComponent(url.trim())}`,
    );
    data = await response.json();
  } catch {
    throw new Error(OFFLINE_MESSAGE);
  }
  if (!response.ok) throw new Error(data.error || OFFLINE_MESSAGE);

  // Only ever put https links into an href.
  const formats = (data.formats ?? []).filter(
    (f) => typeof f.url === "string" && f.url.startsWith("https://"),
  );
  if (formats.length === 0) throw new Error(NO_VIDEO);

  return {
    platform: data.platform ?? "",
    title: data.title || "Video",
    thumbnail: data.thumbnail ?? null,
    duration: data.duration ?? null,
    formats,
  };
}
