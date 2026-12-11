import { env } from "@/data/env/server";
import { createTicket } from "@/lib/download/ticket";
import { createRateLimiter } from "@/services/media-worker/src/limits";

// Best effort: serverless instances don't share memory. The worker enforces the real limit.
const allow = createRateLimiter(30, 60_000);

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!allow(ip)) {
    return Response.json({ error: "Too many requests. Please wait a minute." }, { status: 429 });
  }

  const body = (await request.json().catch(() => null)) as { url?: unknown } | null;
  const result = createTicket(body?.url, { workerUrl: env.WORKER_URL, secret: env.WORKER_SECRET });

  return Response.json(result.body, {
    status: result.status,
    headers: { "Cache-Control": "no-store" },
  });
}
