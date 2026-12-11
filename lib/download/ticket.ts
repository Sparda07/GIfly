import { detectPlatform } from "@/lib/platform/detect";
import { signToken } from "@/services/media-worker/src/token";

import { OFFLINE_MESSAGE } from "./messages";
export { OFFLINE_MESSAGE };

export type Ticket = { url: string; token: string; workerUrl: string };
export type TicketResult =
  | { status: 200; body: Ticket }
  | { status: 400 | 503; body: { error: string } };

/** Validates a pasted link and signs a short-lived token for the media worker. */
export function createTicket(
  input: unknown,
  config: { workerUrl: string | undefined; secret: string | undefined }
): TicketResult {
  const url = typeof input === "string" ? input.trim() : "";
  if (!url || !detectPlatform(url)) {
    return { status: 400, body: { error: "Please paste a YouTube, Facebook, Instagram or X link." } };
  }
  if (!config.workerUrl || !config.secret) {
    return { status: 503, body: { error: OFFLINE_MESSAGE } };
  }
  return {
    status: 200,
    body: {
      url,
      token: signToken(url, config.secret),
      workerUrl: config.workerUrl.replace(/\/+$/, ""),
    },
  };
}
