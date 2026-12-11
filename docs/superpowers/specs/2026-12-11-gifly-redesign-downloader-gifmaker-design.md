# GIFLY: নতুন ডিজাইন + Video Downloader + নিজস্ব GIF Maker

তারিখ: 2026-12-11

## উদ্দেশ্য ও কারণ

GIFLY একটা ফ্রি consumer সাইট। এখন সাইটটা স্লো, আর শুধু Shotstack API দিয়ে low-quality GIF বানায়। মালিকের বাজেট শূন্য। তিনটা জিনিস চাই:

1. **Video downloader, হোমপেজে, login ছাড়া।** YouTube, Facebook, X/Twitter বা Instagram লিংক দিলে ভিডিও PC বা মোবাইলে ডাউনলোড হবে।
2. **নিজস্ব GIF maker, sign in করার পর।** লিংক দিয়ে বা ফাইল আপলোড করে, trim আর crop করে high quality GIF ডাউনলোড। Shotstack পুরোপুরি বাদ।
3. **সিম্পল কিন্তু মডার্ন ডিজাইন।** সবার আগে দরকার দ্রুত লোড হওয়া।

## লক্ষ্য

- হোমপেজ হালকা হবে। ভারী অ্যানিমেশন, বাইরের বড় ছবি আর অপ্রয়োজনীয় client JS থাকবে না।
- চার প্ল্যাটফর্ম থেকে MP4 ডাউনলোড হবে, quality বেছে নেওয়া যাবে (যেটা পাওয়া যায়, সর্বোচ্চ 1080p)। মোবাইলেও ফাইল হিসেবে সেভ হবে।
- GIF maker-এ ভিডিও আসবে ফাইল আপলোড করে বা লিংক দিয়ে। trim, crop, size আর fps বেছে নেওয়া যাবে। GIF বানানো হবে palette-based high quality পদ্ধতিতে।
- খরচ শূন্য বা প্রায় শূন্য।

## যা করা হবে না (non-goals)

- শুধু অডিও (MP3) ডাউনলোড, playlist ডাউনলোড।
- GIF-এ text বা sticker, speed বদলানো, বা অন্য কোনো এডিটিং।
- বানানো GIF ক্লাউডে সেভ করা বা history রাখা। storage-এ খরচ আছে।
- Paid plan বা daily limit enforce করা। DB-তে `plan` কলাম যেমন আছে তেমনই থাকবে।
- Clerk webhook দিয়ে user sync করা।

## যা হলে কাজটা ব্যর্থ ধরা হবে (anti-goals)

- নতুন ডিজাইন দেখতে সুন্দর কিন্তু আগের চেয়ে ভারী বা স্লো।
- কোনো খরচ বাড়ে এমন সার্ভিস: paid API, storage বা proxy।
- বাইরের কেউ worker-কে ফ্রি proxy হিসেবে অপব্যবহার করতে পারে।
- মোবাইলে ডাউনলোড বাটন চাপলে ফাইল সেভ না হয়ে শুধু ভিডিও প্লে হয়।

## সীমাবদ্ধতা

- **Next.js 16.4** ব্যবহার হচ্ছে, `cacheComponents: true` চালু। `middleware.ts` deprecated, এর বদলে `proxy.ts` লাগবে (`node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md`)। কোড লেখার আগে সংশ্লিষ্ট docs পড়তে হবে।
- **Vercel Hobby** (ফ্রি): function-এর সময়সীমা আর bandwidth সীমিত। ভারী ভিডিও ট্রাফিক Vercel দিয়ে যাবে না।
- **YouTube datacenter IP block করে।** তাই YouTube সব হোস্টে নির্ভরযোগ্যভাবে চলবে না। এটা জানা ঝুঁকি। worker host-agnostic হবে, যাতে প্রয়োজনে ঘরের PC-তে সরানো যায়।
- **Fly.io trial শেষ।** worker এখন বন্ধ। কোথায় হোস্ট হবে, সেটা মালিকের সিদ্ধান্ত (নিচে "খোলা প্রশ্ন")।
- ToS ঝুঁকি: প্ল্যাটফর্মগুলো ডাউনলোড নিষেধ করে। মালিক এটা জানেন।

## যেসব উপায় বিবেচনা করা হয়েছে

**GIF কোথায় বানানো হবে**
- **A. সার্ভারে ffmpeg:** দ্রুত আর quality সবসময় একই, কিন্তু CPU আর bandwidth-এ টাকা লাগে।
- **B. ব্রাউজারে ffmpeg.wasm (বেছে নেওয়া হয়েছে):** সার্ভারে খরচ শূন্য। ffmpeg.wasm লোড হবে শুধু GIF maker পেজে। মোবাইলে ধীর, তাই সীমা রাখা হবে।
- বেছে নেওয়ার কারণ: বাজেট শূন্য।

**ভিডিও কীভাবে ডাউনলোড হবে**
- **`youtubei.js` রেখে দেওয়া:** শুধু YouTube চলে, আর 360p পর্যন্ত। বাদ।
- **Worker-এ `yt-dlp` + `ffmpeg` (বেছে নেওয়া হয়েছে):** চার প্ল্যাটফর্মই চলে, আর আলাদা ভিডিও ও অডিও stream জোড়া লাগানো যায়।
- **"Worker শুধু লিংক খুঁজে দেবে, ব্রাউজার সরাসরি নামাবে":** অন্য ডোমেইনের লিংকে ব্রাউজার `download` attribute মানে না, মোবাইলে ভিডিও শুধু প্লে হয়। তাছাড়া YouTube লিংক IP-লক থাকে। তাই এটা বাদ। worker সব ফাইল `Content-Disposition: attachment` দিয়ে stream করবে। bandwidth বাঁচাতে Vercel বাদ দিয়ে **ব্রাউজার সরাসরি worker থেকে নামাবে।**

## ডিজাইন

### ১. পরিষ্কার + security (আগে করা হবে)

- `app/action/shotstack.ts`, `app/action/youtube.ts`, `app/dashboard/youtube-test/` মুছে ফেলা হবে। এর ফলে আগের review-এর public server action আর SSRF সমস্যাও চলে যায়।
- `processJob` আর `createJob` বাদ। `jobs` টেবিল আপাতত DB-তে থাকবে, কোড আর ব্যবহার করবে না। drop করার migration এখন হবে না।
- `middleware.ts` → `proxy.ts` (Next 16)। Public route: `/`, `/contact`, `/sign-in(.*)`, `/sign-up(.*)`, `/api/download-token`। `/dashboard(.*)`-এ login লাগবে।
- env থেকে `SHOTSTACK_API_KEY` আর `YOUTUBE_PO_TOKEN`/`VISITOR_DATA` বাদ। নতুন env:
  - `NEXT_PUBLIC_WORKER_URL`
  - `WORKER_SECRET` (আগের `YOUTUBE_RESOLVER_SECRET`-এর নতুন নাম)
- `.env.example` থেকে আসল DB পাসওয়ার্ড সরানো হবে, `NNEXT_` টাইপো ঠিক করা হবে। client env-এর বাধ্যতামূলক redirect variable-গুলো ঐচ্ছিক করা হবে।
- `services/youtube-resolver/node_modules` git থেকে সরানো হবে, `.gitignore`-এ `node_modules` (anchor ছাড়া) দেওয়া হবে।
- অব্যবহৃত dependency সরানো হবে: `youtubei.js`, `svix`, আর `motion` যদি আর কোথাও না লাগে।

### ২. ডিজাইন আর গতি

**নীতি:**
- পেজগুলো server component হবে। শুধু input box-এর মতো ছোট অংশ client component।
- হোমপেজে কোনো অ্যানিমেশন লাইব্রেরি থাকবে না। CSS transition যথেষ্ট।

**Theme:**
- dark/light এখন JS-এর `darkMode` state দিয়ে চলে। এর বদলে Tailwind-এর `dark:` class ব্যবহার হবে।
- `<head>`-এ ছোট inline script থাকবে, যাতে পেজ লোডের সময় সাদা আলোর ঝলক (flash) না হয়।
- `ThemeContext` শুধু toggle বাটনের জন্য থাকবে।

**মুছে ফেলা হবে:**
- `ContactAnimations.tsx` (3D marquee + background lines)
- `PlatformTheme.tsx`, `PlatformThemeContext.tsx`
- Unsplash ছবি আর `next.config` থেকে `images.unsplash.com`
- `/docs` লিংক

**হোমপেজের গঠন:**

```
┌──────────────────────────────────────────────────────┐
│ ◉ GIFLY            Contact   GIF Maker   ☾   [Sign in]│
├──────────────────────────────────────────────────────┤
│        Download any video. Make perfect GIFs.        │
│   YouTube · Facebook · Instagram · X — free, fast.   │
│  ┌───────────────────────────────────────┬────────┐  │
│  │ 🔗 Paste a video link…                 │ Fetch  │  │
│  └───────────────────────────────────────┴────────┘  │
│   [YouTube] [Facebook] [Instagram] [X]  ← detected   │
│                                                      │
│  ┌ result card (after Fetch) ───────────────────────┐ │
│  │ [thumb]  Video title                 2:31        │ │
│  │          ( 1080p ) ( 720p ) ( 480p ) ( 360p )    │ │
│  │          [ ⬇ Download MP4 ]                      │ │
│  └──────────────────────────────────────────────────┘ │
├──────────────────────────────────────────────────────┤
│  1 Paste link → 2 Pick quality → 3 Save   (3 cards)  │
├──────────────────────────────────────────────────────┤
│  GIF Maker band: "Trim, crop, export HD GIFs"        │
│  [ Open GIF Maker → ]  (sign-in required)            │
├──────────────────────────────────────────────────────┤
│  footer: © GIFLY · Contact                           │
└──────────────────────────────────────────────────────┘
```

**চেহারা:**
- আগের brand রাখা হবে: purple থেকে pink gradient, Roboto Flex ফন্ট, dark default।
- একটাই accent রঙ, বড় হালকা টাইপোগ্রাফি, ছায়া কম।
- লিংক দিলে যে প্ল্যাটফর্ম ধরা পড়ে, তার chip হাইলাইট হবে। শুধু CSS দিয়ে।

**অন্যান্য:**
- Contact পেজ একই ধাঁচে সরল করা হবে: তথ্য আর দুইটা কার্ড, অ্যানিমেশন ছাড়া।
- `lib/platform/detect.ts`-এ `facebook` (`facebook.com`, `fb.watch`, `m.facebook.com`) যোগ হবে।

### ৩. Video downloader

**Worker:** `services/youtube-resolver` → `services/media-worker`

- Docker image: `node:22-slim`, `ffmpeg`, আর `yt-dlp`-এর standalone binary, সাথে নির্দিষ্ট version pin।
- YouTube-এর জন্য JS runtime হিসেবে image-এর Node ব্যবহার হবে।
- একই image Fly, Oracle বা যেকোনো Docker হোস্টে চলবে। Windows PC-তে Docker ছাড়াও `yt-dlp.exe` আর `ffmpeg.exe` PATH-এ রেখে `node` দিয়ে চালানো যাবে।
- Endpoint:
  - `GET /` → health check।
  - `GET /info?url=…&token=…` → JSON ফেরত দেবে: `{ title, thumbnail, duration, platform, qualities: [1080,720,480,360…] }`। মূলত `yt-dlp -J`।
  - `GET /download?url=…&q=720&token=…` → `yt-dlp` দিয়ে সেই উচ্চতা পর্যন্ত সবচেয়ে ভালো ভিডিও আর অডিও নামিয়ে, ffmpeg দিয়ে MP4 বানিয়ে stdout-এ stream করবে।
    - ffmpeg-এ fragmented MP4 (`-movflags frag_keyframe+empty_moov`) দেওয়া হবে, যাতে ফাইল পুরো তৈরি হওয়ার আগেই পাঠানো শুরু করা যায়।
    - header: `Content-Disposition: attachment; filename="<safe-title>.mp4"`।
    - ব্রাউজার ডাউনলোড বাতিল করলে child process kill হবে।
- **অপব্যবহার ঠেকানো:**
  - token হবে HMAC-SHA256(`WORKER_SECRET`, `url|expiry`), মেয়াদ ১০ মিনিট।
  - শুধু চার প্ল্যাটফর্মের hostname গ্রহণ করা হবে। অন্য URL হলে 400।
  - প্রতি IP-তে মিনিটে কয়েকটা request (in-memory)।
  - একসাথে সর্বোচ্চ কয়েকটা ডাউনলোড চলবে।
  - ভিডিওর দৈর্ঘ্যের একটা ঊর্ধ্বসীমা থাকবে (builder ঠিক করবে, যেমন ৬০ মিনিট)।
- CORS: শুধু সাইটের origin (`ALLOWED_ORIGIN` env) থেকে `/info`।
- যে error-এর মানে YouTube bot-block করেছে, সেটা চিনে ইউজারকে বোঝার মতো বার্তা দেখাবে।

**Next অংশ:**
- `app/api/download-token/route.ts` (POST `{url}`):
  - প্ল্যাটফর্ম যাচাই করবে, token sign করবে, ফেরত দেবে `{ infoUrl, downloadBase }`।
  - login লাগবে না। এখানেও IP-ভিত্তিক হালকা rate limit, best-effort।
- হোমপেজের client island:
  1. লিংক দিলে token নেবে।
  2. তারপর `/info` থেকে তথ্য আনবে।
  3. ফলাফলের কার্ডে quality বাছাই দেখাবে।
  4. ডাউনলোড বাটন worker-এর `/download` URL-এর একটা সাধারণ `<a href>`। ব্রাউজার নিজেই ফাইল সেভ করবে, ফলে মোবাইলেও কাজ করবে।

### ৪. GIF maker (`/dashboard`, login লাগবে)

- `/dashboard` পেজটাই GIF maker। আগের stats আর recent activity থাকবে না।
- **Input (দুটো ট্যাব):**
  - **Upload:** mp4, webm বা mov, সর্বোচ্চ 100MB।
  - **Link:** token নিয়ে worker-এর `/download?q=480` থেকে `fetch` করে blob বানানো হবে।
    - এর জন্য worker-এর `/download`-এও CORS লাগবে।
    - GIF-এর জন্য উৎস ভিডিও ৫ মিনিটের বেশি হলে নিষেধ।
- **Editor:**
  - `<video>` preview থাকবে।
  - **Trim:** দুই হাতলের range slider আর সংখ্যা দিয়ে লেখার ঘর। সর্বোচ্চ ১৫ সেকেন্ড।
  - **Crop:** ভিডিওর ওপর টানা যায় এমন আর size বদলানো যায় এমন বক্স। অনুপাতের preset: Free, 1:1, 4:5, 16:9, 9:16।
  - **Settings:** width 320, 480, 640 বা 800 (default 480)। fps 10, 15, 20 বা 24 (default 15)।
- **Encode:**
  - `@ffmpeg/ffmpeg` আর `@ffmpeg/core`, single-thread।
  - multi-thread-এ COOP/COEP header লাগে, তাতে Clerk ভেঙে যায়। তাই single-thread।
  - core ফাইল jsDelivr থেকে (pinned version, `toBlobURL`), যাতে Vercel-এর bandwidth খরচ না হয়।
  - লোড হবে dynamic import দিয়ে, শুধু এই পেজে।
  - Filter: `trim → crop → fps → scale(lanczos) → split → palettegen(stats_mode=diff) → paletteuse(dither=sierra2_4a)`।
- **Output:**
  - progress bar থাকবে।
  - তৈরি GIF-এর preview আর ফাইলের size দেখাবে।
  - "Download GIF" বাটন (blob URL, `download` attribute)।
  - "আবার এডিট করুন" দিয়ে আগের অবস্থায় ফেরা যাবে।
- ffmpeg-এর argument বানানো আর crop-এর হিসাব pure function হবে (`lib/gif/…`), যাতে unit test করা যায়।

## যা builder-এর ওপর ছেড়ে দেওয়া

- উপাদানগুলোর সঠিক spacing আর রঙের মান, icon (lucide আগে থেকেই আছে)।
- rate limit আর concurrency-র সঠিক সংখ্যা।
- test framework। সুপারিশ: `vitest`, pure logic-এর জন্য (platform detect, token sign/verify, crop math, ffmpeg args)।
- worker-এর ফাইল কাঠামো।

## হোস্টিং সিদ্ধান্ত (মালিকের)

- Worker চলবে **Oracle Cloud Always Free VM**-এ (Docker)। অ্যাকাউন্ট খোলা আর VM বানানো মালিক নিজে করবেন। repo-তে ধাপে ধাপে নির্দেশনা থাকবে: `services/media-worker/DEPLOY-ORACLE.md`। এর মধ্যে HTTPS-এর জন্য ফ্রি Caddy + sslip.io ডোমেইনের ব্যবস্থাও থাকবে।
- YouTube block হলে বিকল্প হিসেবে একই কোড নিজের PC-তে চালানোর নির্দেশনাও থাকবে।
- `fly.toml` মুছে ফেলা হবে।
