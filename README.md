# GIFLY

একটা ফ্রি ওয়েবসাইট, যেখানে দুটো কাজ করা যায়:

- **Video Downloader** (হোমপেজে, login লাগবে না): YouTube, Facebook, Instagram বা X থেকে MP4 ডাউনলোড, 1080p পর্যন্ত।
- **GIF Maker** (`/dashboard`, login লাগবে): আপলোড বা লিংক থেকে ভিডিও নিয়ে trim আর crop করে HD GIF বানানো। পুরো কাজটা ইউজারের ব্রাউজারে হয় (ffmpeg.wasm), তাই সার্ভারের কোনো খরচ নেই।

## কীভাবে কাজ করে

```
Browser ──► Next.js (Vercel)  /api/download-token  → 10 মিনিটের signed token
   │
   └──────► Media worker (Oracle VM, yt-dlp + ffmpeg)  /info, /download  → MP4 stream
```

- `app/`: Next.js 16 পেজ। হোমপেজ আর Contact static, তাই খুব দ্রুত লোড হয়।
- `services/media-worker/`: ভিডিও ডাউনলোডের আলাদা সার্ভার। চালু করার নির্দেশনা:
  - [DEPLOY-ORACLE.md](services/media-worker/DEPLOY-ORACLE.md): Oracle Cloud Always Free-এ চালানো (প্রধান উপায়)।
  - [RUN-ON-PC.md](services/media-worker/RUN-ON-PC.md): নিজের PC-তে চালানো (YouTube block হলে, বা লোকাল টেস্টের জন্য)।
- `lib/gif/`: GIF বানানোর হিসাব (trim, crop, ffmpeg arguments) আর ffmpeg.wasm wrapper।
- `public/vendor/ffmpeg/`: `@ffmpeg/ffmpeg`-এর কপি। এখানে হাতে বদলাবেন না। প্যাকেজ আপগ্রেডের পর চালান: `npm run vendor:ffmpeg`।

## Environment variables

`.env.example` দেখুন। Vercel-এ যেগুলো লাগবে:

| Name | কী |
|---|---|
| `DATABASE_URL` | Neon Postgres |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Clerk login |
| `WORKER_URL` | Media worker-এর ঠিকানা, যেমন `https://1-2-3-4.sslip.io` |
| `WORKER_SECRET` | worker-এর `.env`-এর একই secret (অন্তত 16 অক্ষর) |

`WORKER_URL` সেট না থাকলে হোমপেজে দেখাবে "Downloader is temporarily offline"। বাকি সাইট ঠিকমতো চলবে।

## লোকালি চালানো

```bash
npm install
npm run dev          # http://localhost:3000
npm test             # unit tests (vitest)
npm run lint
npm run build
```

Downloader লোকালি পরীক্ষা করতে worker চালু করুন ([RUN-ON-PC.md](services/media-worker/RUN-ON-PC.md))। তারপর `.env.local`-এ `WORKER_URL=http://localhost:8787` আর `WORKER_SECRET=...` দিন।

## জানা সীমাবদ্ধতা

- YouTube ডাটাসেন্টারের IP প্রায়ই block করে। Oracle-এ YouTube না চললে worker নিজের PC-তে চালান। Facebook, Instagram আর X সাধারণত চলে।
- কিছু Instagram বা Facebook ভিডিও login ছাড়া দেখা যায় না। ওগুলো ডাউনলোড হবে না।
- GIF সর্বোচ্চ ১৫ সেকেন্ড। আপলোড সর্বোচ্চ 100 MB। লিংক থেকে GIF বানাতে ভিডিও ৫ মিনিটের কম হতে হবে।
