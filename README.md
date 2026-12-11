# GIFLY

একটা ফ্রি ওয়েবসাইট, যেখানে দুটো কাজ করা যায়:

- **Video Downloader** (হোমপেজে, login লাগবে না): Facebook, Instagram বা X থেকে MP4 ডাউনলোড, HD পর্যন্ত। YouTube শিগগিরই আসছে।
- **GIF Maker** (`/dashboard`, login লাগবে): আপলোড বা লিংক থেকে ভিডিও নিয়ে trim আর crop করে HD GIF বানানো। পুরো কাজটা ইউজারের ব্রাউজারে হয় (ffmpeg.wasm), তাই সার্ভারের কোনো খরচ নেই।

## কীভাবে কাজ করে

```
Browser ──► /api/resolve (Vercel Python function, yt-dlp)  → টাইটেল, ছবি, সরাসরি MP4 লিংক
   │
   └──────► Facebook / Instagram / X-এর CDN  → ব্রাউজার সরাসরি MP4 নামায় (Vercel দিয়ে ভিডিও যায় না)

YouTube (ঐচ্ছিক, পরে): Browser ──► /api/download-token ──► Media worker (yt-dlp + ffmpeg)
```

- `api/resolve.py`: Vercel-এর ফ্রি Python function। কোনো আলাদা সার্ভার, কার্ড বা টাকা লাগে না। Python dependency `requirements.txt`-এ।

- `app/`: Next.js 16 পেজ। হোমপেজ আর Contact static, তাই খুব দ্রুত লোড হয়।
- `services/media-worker/`: শুধু YouTube-এর জন্য আলাদা সার্ভার (ঐচ্ছিক, এখনো hosted না)। চালু করার নির্দেশনা:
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

`WORKER_URL` আর `WORKER_SECRET` শুধু YouTube-এর জন্য, ঐচ্ছিক। না থাকলে YouTube লিংকে দেখাবে "YouTube downloads are coming soon"। Facebook, Instagram আর X এগুলো ছাড়াই চলে।

## লোকালি চালানো

```bash
npm install
npm run dev          # http://localhost:3000
npm test             # unit tests (vitest)
npm run lint
npm run build
```

Downloader লোকালি পরীক্ষা করতে Python 3.12+ লাগবে:

```bash
pip install yt-dlp
npm run dev:py       # /api/resolve লোকালি (port 5328); npm run dev এটাকেই ব্যবহার করে
npm run test:py      # Python unit tests
```

## জানা সীমাবদ্ধতা

- YouTube ক্লাউড সার্ভার (Vercel-সহ) block করে, তাই YouTube-এর জন্য পরে নিজের PC-তে worker লাগবে।
- কিছু ব্রাউজারে ভিডিও সেভ না হয়ে নতুন ট্যাবে চলতে পারে (অন্য সাইটের ফাইল বলে)। তখন ⋮ → Download বা right-click → Save video as।
- কিছু Instagram বা Facebook ভিডিও login ছাড়া দেখা যায় না। ওগুলো ডাউনলোড হবে না।
- GIF সর্বোচ্চ ১৫ সেকেন্ড। আপলোড সর্বোচ্চ 100 MB। লিংক থেকে GIF বানাতে ভিডিও ৫ মিনিটের কম হতে হবে।
