# GIFLY Redesign + Downloader + GIF Maker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the slow Shotstack-based site with a fast server-first redesign, a public video downloader backed by a yt-dlp worker, and a signed-in in-browser GIF maker.

**Architecture:** Next.js 16 pages are server components with small client islands. A separate Docker worker (`services/media-worker`, yt-dlp + ffmpeg) serves `/info` and `/download`; the browser talks to it directly using short-lived HMAC tokens minted by a Next route handler. GIFs are encoded client-side with ffmpeg.wasm (single-thread) loaded only on `/dashboard`.

**Tech Stack:** Next.js 16.4 (cacheComponents, `proxy.ts`), React 19, Tailwind 4, Clerk 7, Drizzle/Neon (unchanged), Node 22 worker, yt-dlp (latest release binary), ffmpeg, `@ffmpeg/ffmpeg@0.12.15` + `@ffmpeg/core@0.12.10` + `@ffmpeg/util@0.12.2`, vitest.

**Spec:** `docs/superpowers/specs/2026-12-11-gifly-redesign-downloader-gifmaker-design.md`

## Global Constraints

- Zero paid services. No Shotstack, no storage, no proxies.
- Next 16: read the relevant guide in `node_modules/next/dist/docs/` before writing Next code. Use `proxy.ts`, not `middleware.ts`.
- Supported platforms: youtube, facebook, instagram, x. Hostnames: `youtube.com`/`*.youtube.com`/`youtu.be`, `facebook.com`/`*.facebook.com`/`fb.watch`, `instagram.com`/`*.instagram.com`, `x.com`/`*.x.com`/`twitter.com`/`*.twitter.com`. Reddit is dropped from the UI.
- Token: HMAC-SHA256 over `url|expiresAtMs` with `WORKER_SECRET`, TTL 10 minutes, hex signature. Format `"<expiresAtMs>.<hex>"`.
- Download qualities offered: heights among 1080, 720, 480, 360 that the video has (max 1080).
- GIF limits: clip ≤ 15 s, upload ≤ 100 MB, link source ≤ 5 minutes, width ∈ {320, 480, 640, 800} default 480, fps ∈ {10, 15, 20, 24} default 15. Aspect presets: Free, 1:1, 4:5, 16:9, 9:16.
- GIF filter chain: `trim → crop → fps → scale(lanczos) → split → palettegen(stats_mode=diff) → paletteuse(dither=sierra2_4a)`.
- Brand: name GIFLY, purple→fuchsia→pink gradient accent, Roboto Flex, dark default.
- Homepage loads no animation library and no remote images.

## Review Focus

1. Pasted URLs with surrounding whitespace or tracking params (`?si=`, `&t=`) should still work. Platform detect tests trim and accept these.
2. A video with no 1080p (e.g., an Instagram reel at 720 max) should offer only the heights it has. Covered by the `pickQualities` test.
3. A tampered or expired token, or a URL that differs from the signed one, should be rejected (401). Covered by token tests.
4. Video titles with `/ \ : * ? " < > |`, emoji or empty title should produce a safe filename that falls back to `gifly-video.mp4`. Covered by `safeFilename` test.
5. A crop box dragged beyond the video edges, or with odd pixel sizes, should clamp inside and round to even numbers, since ffmpeg needs even dimensions for some encoders. Covered by `clampCrop` test.

---

### Task 1: Cleanup, security, Next 16 proxy

**Files:**
- Delete: `app/action/shotstack.ts`, `app/action/youtube.ts`, `app/action/jobs.ts`, `app/dashboard/youtube-test/`, `app/api/jobs/`, `app/api/webhooks/`, `app/(marketing)/_components/PlatformTheme.tsx`, `app/(marketing)/_context/PlatformThemeContext.tsx`, `services/youtube-resolver/fly.toml`
- Move: `middleware.ts` → `proxy.ts`
- Modify: `data/env/server.ts`, `data/env/client.ts`, `.gitignore`, `.env.example`, `package.json`, `next.config.ts`
- Git: `git rm -r --cached services/youtube-resolver/node_modules`

- [ ] Step 1: Delete the files listed. Temporarily stub the dashboard page to a placeholder `<main>` so the build passes. Task 7 replaces it.
- [ ] Step 2: Create `proxy.ts` with `clerkMiddleware`. Public routes: `/`, `/contact`, `/sign-in(.*)`, `/sign-up(.*)`, `/api/download-token`. Keep the existing matcher.
- [ ] Step 3: Set up the server env: `DATABASE_URL`, `CLERK_SECRET_KEY`, `WORKER_SECRET` (optional string). Set up the client env: `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, plus `NEXT_PUBLIC_WORKER_URL` (optional url). Make the redirect vars optional.
- [ ] Step 4: Rewrite `.env.example` with placeholders only, so no secrets. `.gitignore`: change `/node_modules` to `node_modules`, and add `!.env.example`.
- [ ] Step 5: `npm uninstall youtubei.js svix`. Remove the unsplash `remotePatterns`.
- [ ] Step 6: Run `npx tsc --noEmit && npm run lint`. Expected: no errors from the deleted modules.
- [ ] Step 7: Commit with message `chore: remove Shotstack pipeline, migrate to proxy.ts, fix env and gitignore`.

### Task 2: Shared logic + tests (platform detect, token)

**Files:**
- Modify: `lib/platform/detect.ts`
- Create: `services/media-worker/src/token.ts` (canonical; Next imports it via `@/services/media-worker/src/token`)
- Create: `vitest.config.ts`, `lib/platform/detect.test.ts`, `services/media-worker/src/token.test.ts`

**Interfaces (Produces):**
- `type Platform = "youtube" | "facebook" | "instagram" | "x"`; `detectPlatform(value: string): Platform | null` (trims input; null for invalid or unsupported).
- `signToken(url: string, secret: string, now?: number): string`; `verifyToken(url: string, token: string, secret: string, now?: number): boolean` (constant-time compare; TTL 600_000 ms).

- [ ] Step 1: `npm i -D vitest`. Add the `"test": "vitest run"` script. Add a config with the `@` alias pointing to the root.
- [ ] Step 2: Write the failing tests.
  - detect:
    - `detectPlatform(" https://youtu.be/abc?si=x ")` → `"youtube"`
    - `https://m.facebook.com/watch?v=1` → `"facebook"`
    - `https://fb.watch/abc` → `"facebook"`
    - `https://www.instagram.com/reel/x/` → `"instagram"`
    - `https://twitter.com/a/status/1` → `"x"`
    - `https://evil-youtube.com/` → `null`
    - `"not a url"` → `null`
    - `ftp://youtube.com` → `null`
  - token:
    - round-trip is true
    - different url → false
    - `now` past expiry → false
    - flipped hex char → false
    - malformed token `"abc"` → false
- [ ] Step 3: Run `npm test`. Expected: FAIL.
- [ ] Step 4: Implement both. `token.ts` uses only `node:crypto`.
- [ ] Step 5: Run `npm test`. Expected: PASS.
- [ ] Step 6: Commit with message `feat: platform detection with facebook, HMAC download tokens`.

### Task 3: Media worker (yt-dlp + ffmpeg)

**Files:**
- Rename dir: `services/youtube-resolver` → `services/media-worker` (`git mv`). Delete the old `src/server.ts` content.
- Create: `src/server.ts`, `src/ytdlp.ts`, `src/limits.ts`, `src/util.ts`, `src/util.test.ts`, `Dockerfile`, `DEPLOY-ORACLE.md`, `RUN-ON-PC.md`, `docker-compose.yml`, `Caddyfile`
- `package.json`: deps `tsx` only. Script `start: tsx src/server.ts`.

**Interfaces:**
- Consumes: `verifyToken`, `detectPlatform` logic (worker keeps its own copy of the allowed-host check in `util.ts` → `isAllowedUrl(url: string): boolean`, because the worker can't import Next code).
- Produces:
  - HTTP `GET /info?url&token` → `{ title: string; thumbnail: string | null; duration: number | null; qualities: number[] }`.
  - HTTP `GET /download?url&q&token` → `video/mp4` stream with attachment filename.
  - Errors: JSON `{ error: string }` with status 400/401/422/429/503.
  - `util.ts`: `pickQualities(formats: {height?: number|null; vcodec?: string}[]): number[]`; `safeFilename(title: string | undefined): string`; `isAllowedUrl(url: string): boolean`; `friendlyError(stderr: string): string`.

- [ ] Step 1: Write the failing tests in `util.test.ts`.
  - `pickQualities([{height:2160},{height:720},{height:480},{height:144},{height:null},{height:720,vcodec:"none"}])` → `[1080, 720, 480, 360]`. Rule: offer every rung of [1080,720,480,360] that is ≤ the max video height. The yt-dlp selector `height<=H` picks the best available under it. `vcodec:"none"` and null heights are ignored. `pickQualities([{height:720}])` → `[720,480,360]`. If the max height is < 360 (e.g. only 240), return `[360]` so there's always one option.
  - `pickQualities([])` → `[]`.
  - `safeFilename('a/b:c*?"<>|')` → `"a b c.mp4"` (collapse whitespace, trim).
  - `safeFilename("")` → `"gifly-video.mp4"`.
  - `safeFilename(80+ chars)` → truncated to ≤ 80 chars + `.mp4`.
  - `isAllowedUrl("https://www.youtube.com/watch?v=1")` → true; `"http://localhost:8787"` → false.
  - `friendlyError("Sign in to confirm you're not a bot")` → contains `"YouTube"`; `friendlyError("Private video")` → contains `"private"`.
- [ ] Step 2: Run `npx vitest run services/media-worker`. Expected: FAIL. Then implement `util.ts`. Expected: PASS.
- [ ] Step 3: Implement `ytdlp.ts`.
  - `getInfo(url)` spawns `yt-dlp -J --no-playlist --js-runtimes node <url>`, with a 30 s timeout. It parses `title`, `thumbnail`, `duration`, `formats`.
  - `streamDownload(url, height, res)` spawns `yt-dlp -f "bv*[height<=H][ext=mp4]+ba[ext=m4a]/bv*[height<=H]+ba/b[height<=H]/b" --no-playlist --js-runtimes node -o - --merge-output-format mkv <url>`. This is piped into `ffmpeg -i pipe:0 -c copy -movflags frag_keyframe+empty_moov -f mp4 pipe:1`. Kill both processes on `res.close`.
  - Env `YTDLP_PATH`, `FFMPEG_PATH` default to `yt-dlp`/`ffmpeg`.
- [ ] Step 4: Implement `limits.ts`.
  - `rateLimit(ip): boolean`: 20 requests/min per IP, sliding window, `Map`.
  - `acquireSlot()/releaseSlot()`: max 3 concurrent downloads.
  - Max duration 3600 s, checked in `/download` via `getInfo` before streaming.
- [ ] Step 5: Implement `server.ts` with `node:http`.
  - CORS: `Access-Control-Allow-Origin: ALLOWED_ORIGIN` (env, comma list) on `/info` and `/download`. Also add `Access-Control-Expose-Headers: Content-Disposition`.
  - Verify the token with `WORKER_SECRET` (required at startup, exit if missing).
  - Client IP from `x-forwarded-for` first hop.
- [ ] Step 6: Write the Dockerfile.
  - `node:22-slim`
  - `apt-get install -y ffmpeg ca-certificates curl python3`
  - `curl -L https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp -o /usr/local/bin/yt-dlp && chmod +x`
  - `npm ci --omit=dev`, `PORT 8787`
- [ ] Step 7: Add `docker-compose.yml` (worker + caddy) and `Caddyfile` (`{$DOMAIN} { reverse_proxy worker:8787 }`).
- [ ] Step 8: Write `DEPLOY-ORACLE.md` (Bengali, step by step): create the account → Ubuntu VM (Ampere A1, 1 OCPU/6GB) → open ports 80/443 in the security list + iptables → install docker → clone repo → `.env` → `DOMAIN=<ip-with-dashes>.sslip.io docker compose up -d` → set Vercel env → update yt-dlp by `docker compose build --pull --no-cache && docker compose up -d`.
- [ ] Step 9: Write `RUN-ON-PC.md` (Bengali): install yt-dlp/ffmpeg via winget, run `npm start`, expose with `cloudflared tunnel --url http://localhost:8787` (free quick tunnel; URL changes on restart).
- [ ] Step 10: Do a local smoke test if yt-dlp and ffmpeg can be installed. Run the worker, hit `/` (expect `{"status":"ok"}`), then `/info` with a valid token for a short public video. Record the result.
- [ ] Step 11: Commit with message `feat: media worker with yt-dlp/ffmpeg, Oracle deploy guide`.

### Task 4: Token route handler

**Files:**
- Create: `app/api/download-token/route.ts`, `lib/download/client.ts`

**Interfaces:**
- Consumes: `detectPlatform`, `signToken`.
- Produces:
  - `POST /api/download-token` with body `{ url }` → `200 { token, workerUrl }` | `400 { error }` | `503 { error: "Downloader is offline" }` when `WORKER_SECRET`/`NEXT_PUBLIC_WORKER_URL` are missing.
  - `lib/download/client.ts` (browser):
    - `getToken(url): Promise<{token, workerUrl}>`
    - `fetchInfo(url): Promise<VideoInfo>`
    - `downloadHref(url, height, token, workerUrl): string`
    - `type VideoInfo = { title; thumbnail; duration; qualities; token; workerUrl }`
- [ ] Step 1: Read `node_modules/next/dist/docs/01-app/01-getting-started/15-route-handlers.md`. Implement the route with a best-effort in-memory IP limit of 30/min. Signing uses the trimmed URL.
- [ ] Step 2: Implement `client.ts`.
- [ ] Step 3: Run `npx tsc --noEmit`. Expected: clean.
- [ ] Step 4: Commit with message `feat: download token endpoint and browser client`.

### Task 5: Theme, layout shell, navbar, contact

**Files:**
- Modify: `app/layout.tsx`, `app/globals.css`, `app/(marketing)/_context/ThemeContext.tsx` → move to `components/theme/ThemeToggle.tsx` (client, toggles `.dark` + localStorage `gifly-theme`)
- Create: `components/site/Logo.tsx`, `components/site/SiteHeader.tsx` (client only where Clerk/toggle need it), `components/site/SiteFooter.tsx`
- Modify: `app/(marketing)/layout.tsx`, `app/(marketing)/contact/page.tsx`, `app/dashboard/layout.tsx` (server)
- Delete: `app/(marketing)/_components/NavBar.tsx`, `app/dashboard/_components/NavBar.tsx`, `app/(marketing)/_components/ContactAnimations.tsx`, `npm uninstall motion`

- [ ] Step 1: Root layout.
  - Add an inline `<script>` in `<head>` that sets `document.documentElement.classList.toggle('dark', localStorage.getItem('gifly-theme') !== 'light')`.
  - Add `suppressHydrationWarning` on `<html>`.
  - `globals.css`: `@custom-variant dark (&:where(.dark, .dark *));` if not already present. Base colors: `--bg` `#fafafa` light / `#0b0a0f` dark.
- [ ] Step 2: `SiteHeader`: logo, links Contact / GIF Maker, toggle, Clerk `Show` sign-in/user button. It is styled with `dark:` classes only, no `darkMode` prop branching.
- [ ] Step 3: Contact page: server component with the same content (email, phone cards). No animation imports.
- [ ] Step 4: Run `npm run build`. Expected: success. Note route types in the output.
- [ ] Step 5: Commit with message `feat: server-first layout, flash-free theme, simplified contact`.

### Task 6: Homepage + downloader island

**Files:**
- Modify: `app/(marketing)/page.tsx` (server component)
- Create: `app/(marketing)/_components/Downloader.tsx` (client), `app/(marketing)/_components/PlatformChips.tsx`

**Interfaces:**
- Consumes: `detectPlatform`, `lib/download/client.ts`.

- [ ] Step 1: Page sections per the spec sketch:
  - hero: H1 `Download any video. Make perfect GIFs.`, sub `YouTube · Facebook · Instagram · X — free, fast, no sign-up.`, and the `<Downloader/>`
  - 3 step cards: Paste link → Pick quality → Save
  - GIF Maker band linking `/dashboard`
  - footer
- [ ] Step 2: Downloader states: `idle | loading | ready | error`.
  - Enter/submit calls `fetchInfo`.
  - The ready card shows thumbnail (`<img>` plain, lazy), title, duration mm:ss, quality pills (default highest), and an `<a href={downloadHref} download>` button.
  - Chips highlight the detected platform as the user types.
  - Errors show inline text (no `alert`).
- [ ] Step 2b: Explicitly handle an offline worker (503 / network error) with the message `Downloader is temporarily offline. Please try again later.`
- [ ] Step 3: Run `npm run build`. Expected: success. `/` should be prerendered static (○ or partial). If Clerk forces it dynamic, wrap the auth parts in `<Suspense>`.
- [ ] Step 4: Commit with message `feat: modern homepage with video downloader`.

### Task 7: GIF maker

**Files:**
- Create: `lib/gif/crop.ts`, `lib/gif/args.ts`, `lib/gif/crop.test.ts`, `lib/gif/args.test.ts`
- Create: `app/dashboard/_components/GifMaker.tsx` (client root), `SourcePicker.tsx`, `TrimSlider.tsx`, `CropBox.tsx`, `ExportPanel.tsx`, `lib/gif/encoder.ts` (ffmpeg.wasm wrapper)
- Modify: `app/dashboard/page.tsx`, delete `app/dashboard/_components/ProcessLinkForm.tsx`

**Interfaces:**
- `type Crop = { x: number; y: number; w: number; h: number }` (source pixels)
- `clampCrop(crop: Crop, videoW: number, videoH: number): Crop`: clamps inside, min 16×16, rounds every value down to even.
- `applyAspect(crop: Crop, aspect: number | null, videoW: number, videoH: number): Crop`: keeps the center, fits the largest box of that aspect inside the current box (null = unchanged).
- `buildGifArgs(o: { input: string; output: string; start: number; end: number; crop: Crop; width: number; fps: number }): string[]`: returns `["-ss", start, "-t", end-start, "-i", input, "-filter_complex", "<chain>", "-loop", "0", output]`. The chain is `[0:v]crop=w:h:x:y,fps=F,scale=W:-2:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=sierra2_4a`. It throws if `end - start > 15` or `end <= start`.
- `encodeGif(file: Blob, opts, onProgress: (ratio:number)=>void): Promise<Blob>` in `encoder.ts`: lazy `import("@ffmpeg/ffmpeg")`, loads core from `https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm` via `toBlobURL`, caches the instance.

- [ ] Step 1: Write the failing tests.
  - `clampCrop({x:-10,y:5,w:2000,h:101},1280,720)` → `{x:0,y:4,w:1280,h:100}`
  - `clampCrop({x:1270,y:0,w:4,h:4},1280,720)` → `w>=16,h>=16`, `x+w<=1280`
  - `applyAspect({x:0,y:0,w:1280,h:720},1,1280,720)` → `{x:280,y:0,w:720,h:720}`
  - `buildGifArgs({...start:2,end:7,width:480,fps:15,crop:{x:0,y:0,w:640,h:360}})` contains `"-ss","2","-t","5"` and a filter string equal to the chain above with values
  - `buildGifArgs(end-start=16)` throws `"Clip must be 15 seconds or less"`
- [ ] Step 2: Run `npm test`. Expected: FAIL. Implement. Expected: PASS.
- [ ] Step 3: `npm i @ffmpeg/ffmpeg@0.12.15 @ffmpeg/util@0.12.2`. Implement `encoder.ts` (writeFile → exec → readFile → `new Blob([data], {type:"image/gif"})`, deleting temp files after).
- [ ] Step 4: UI.
  - `SourcePicker`: tabs Upload (accept `video/mp4,video/webm,video/quicktime`, reject >100MB) and Link (token → `fetch(downloadHref(url,480,...))` → blob; reject duration > 300 s using `fetchInfo` first).
  - `TrimSlider`: two range inputs over duration, number inputs, and the max 15 s window enforced.
  - `CropBox`: overlay on the `<video>`, pointer-drag move + corner resize, aspect preset buttons, display↔source pixel mapping.
  - `ExportPanel`: width/fps selects, Make GIF button, progress bar, result `<img>` + size + Download GIF + Edit again.
- [ ] Step 5: `app/dashboard/page.tsx` renders a heading `GIF Maker` + `<GifMaker/>` (client, loaded with `next/dynamic` `ssr:false` from a client wrapper if required).
- [ ] Step 6: Run `npm test && npx tsc --noEmit && npm run lint && npm run build`. Expected: all pass.
- [ ] Step 7: Commit with message `feat: in-browser HD GIF maker with trim and crop`.

### Task 8: Final verification + README

- [ ] Step 1: Update `README.md` (Bengali + English commands): env vars, how to run the worker, link the deploy docs.
- [ ] Step 2: Run `npm run dev`, fetch `/`, `/contact` (expect 200) and `/dashboard` (expect a redirect to sign-in) with curl. Record timings and the page JS size from the build output.
- [ ] Step 3: Run the full `npm test && npm run lint && npm run build`. Expected: pass.
- [ ] Step 4: Commit with message `docs: README for new architecture`.
