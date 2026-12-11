import { describe, expect, it } from "vitest";
import { verifyToken } from "@/services/media-worker/src/token";
import { createTicket } from "./ticket";

const config = { workerUrl: "https://w.example", secret: "s".repeat(32) };

describe("createTicket", () => {
  it("signs the trimmed url for supported platforms", () => {
    const result = createTicket("  https://youtu.be/abc  ", config);
    expect(result.status).toBe(200);
    if (result.status !== 200) return;
    expect(result.body.url).toBe("https://youtu.be/abc");
    expect(result.body.workerUrl).toBe("https://w.example");
    expect(verifyToken("https://youtu.be/abc", result.body.token, config.secret)).toBe(true);
  });
  it("rejects unsupported links with 400", () => {
    expect(createTicket("https://vimeo.com/1", config)).toEqual({
      status: 400,
      body: { error: "Please paste a YouTube, Facebook, Instagram or X link." },
    });
  });
  it("rejects non-string input with 400", () => {
    expect(createTicket(42, config).status).toBe(400);
  });
  it("reports the downloader offline (503) when it isn't configured", () => {
    expect(createTicket("https://youtu.be/abc", { workerUrl: undefined, secret: undefined })).toEqual({
      status: 503,
      body: { error: "Downloader is temporarily offline. Please try again later." },
    });
  });
});
