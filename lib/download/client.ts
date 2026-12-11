import type { Ticket } from "./ticket";

import { OFFLINE_MESSAGE } from "./messages";
export { OFFLINE_MESSAGE };

export type VideoInfo = {
  title: string;
  thumbnail: string | null;
  duration: number | null;
  qualities: number[];
};

export type FetchedVideo = VideoInfo & { ticket: Ticket };

async function readJson<T>(response: Response): Promise<T> {
  const data = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) throw new Error(data.error || OFFLINE_MESSAGE);
  return data;
}

export async function getTicket(url: string): Promise<Ticket> {
  const response = await fetch("/api/download-token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });
  return readJson<Ticket>(response);
}

function workerUrl(ticket: Ticket, path: "info" | "download", extra: Record<string, string> = {}) {
  const params = new URLSearchParams({ url: ticket.url, token: ticket.token, ...extra });
  return `${ticket.workerUrl}/${path}?${params}`;
}

/** Gets a token, then asks the media worker for the video's title, thumbnail and qualities. */
export async function fetchVideo(url: string): Promise<FetchedVideo> {
  const ticket = await getTicket(url);
  let response: Response;
  try {
    response = await fetch(workerUrl(ticket, "info"));
  } catch {
    throw new Error(OFFLINE_MESSAGE);
  }
  const info = await readJson<VideoInfo>(response);
  return { ...info, ticket };
}

export function downloadHref(ticket: Ticket, height: number): string {
  return workerUrl(ticket, "download", { q: String(height) });
}
