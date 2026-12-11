import { describe, expect, it } from "vitest";

import { OFFLINE_MESSAGE } from "./messages";
import { resolveVideo } from "./resolve";

function fakeFetch(status: number, body: unknown, calls: string[] = []) {
  return (async (input: RequestInfo | URL) => {
    calls.push(String(input));
    return new Response(
      typeof body === "string" ? body : JSON.stringify(body),
      { status },
    );
  }) as typeof fetch;
}

const ok = {
  platform: "x",
  title: "Clip",
  thumbnail: "https://pbs.twimg.com/t.jpg",
  duration: 8,
  formats: [
    { label: "1278p", url: "https://video.twimg.com/a.mp4" },
    { label: "568p", url: "https://video.twimg.com/b.mp4" },
  ],
};

describe("resolveVideo", () => {
  it("calls /api/resolve with the trimmed, encoded link", async () => {
    const calls: string[] = [];
    await resolveVideo(
      "  https://x.com/a/status/1?s=20&t=x  ",
      fakeFetch(200, ok, calls),
    );
    expect(calls).toEqual([
      `/api/resolve?url=${encodeURIComponent("https://x.com/a/status/1?s=20&t=x")}`,
    ]);
  });

  it("returns the video on success", async () => {
    const video = await resolveVideo(
      "https://x.com/a/status/1",
      fakeFetch(200, ok),
    );
    expect(video.title).toBe("Clip");
    expect(video.formats.map((f) => f.label)).toEqual(["1278p", "568p"]);
  });

  it("drops non-https download links", async () => {
    const body = {
      ...ok,
      formats: [{ label: "bad", url: "javascript:alert(1)" }, ok.formats[1]],
    };
    const video = await resolveVideo(
      "https://x.com/a/status/1",
      fakeFetch(200, body),
    );
    expect(video.formats).toEqual([ok.formats[1]]);
  });

  it("throws 'no video' when nothing usable is left", async () => {
    const body = {
      ...ok,
      formats: [{ label: "bad", url: "http://insecure/a.mp4" }],
    };
    await expect(
      resolveVideo("https://x.com/a/status/1", fakeFetch(200, body)),
    ).rejects.toThrow(/No video/);
  });

  it("surfaces the server's friendly error", async () => {
    const f = fakeFetch(422, {
      error:
        "This video is private or needs a login, so it can't be downloaded.",
    });
    await expect(resolveVideo("https://x.com/a/status/1", f)).rejects.toThrow(
      /private/,
    );
  });

  it("shows the offline message when the response isn't JSON", async () => {
    await expect(
      resolveVideo("https://x.com/a/status/1", fakeFetch(500, "<html>")),
    ).rejects.toThrow(OFFLINE_MESSAGE);
  });

  it("shows the offline message when the network fails", async () => {
    const f = (async () => {
      throw new TypeError("Failed to fetch");
    }) as typeof fetch;
    await expect(resolveVideo("https://x.com/a/status/1", f)).rejects.toThrow(
      OFFLINE_MESSAGE,
    );
  });
});
