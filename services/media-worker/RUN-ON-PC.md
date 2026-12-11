# Media worker: নিজের Windows PC-তে চালানো

কখন এটা কাজে লাগে:
- Oracle-এ YouTube block হলে।
- লোকালি পরীক্ষা করতে।

ঘরের ইন্টারনেট সাধারণত YouTube block করে না। অসুবিধা একটাই: PC বন্ধ থাকলে সাইটে ডাউনলোড চলবে না।

## ১. একবারের ইনস্টল (PowerShell)

```powershell
winget install yt-dlp.yt-dlp
winget install Gyan.FFmpeg
winget install Cloudflare.cloudflared
```

ইনস্টলের পর PowerShell বন্ধ করে নতুন করে খুলুন।

```powershell
cd E:\SaaS\links\services\media-worker
npm install
```

## ২. Worker চালু করা

```powershell
cd E:\SaaS\links\services\media-worker
$env:WORKER_SECRET = "<Vercel-এর একই secret>"
$env:ALLOWED_ORIGIN = "https://<আপনার-সাইট>.vercel.app,http://localhost:3000"
npm start
```

এই জানালা খোলা রাখুন।

## ৩. ইন্টারনেটে খোলা (ফ্রি Cloudflare tunnel)

আরেকটা PowerShell জানালায় চালান:

```powershell
cloudflared tunnel --url http://localhost:8787
```

এটা একটা ঠিকানা দেখাবে, যেমন `https://abc-def.trycloudflare.com`।

## ৪. Vercel-এ জানানো

- `WORKER_URL` = ওই trycloudflare ঠিকানা।
- `WORKER_SECRET` = একই secret।
- তারপর Redeploy।

> মনে রাখবেন: ফ্রি "quick tunnel"-এর ঠিকানা প্রতিবার `cloudflared` চালু করলে বদলায়। বদলালে Vercel-এ `WORKER_URL` আপডেট করে redeploy করতে হবে। স্থায়ী ঠিকানা চাইলে Cloudflare-এ নিজের ডোমেইন লাগবে।

## লোকাল ডেভেলপমেন্ট

`.env.local`-এ নিচের দুটো লাইন দিলে `npm run dev` সরাসরি লোকাল worker ব্যবহার করবে:

```
WORKER_URL=http://localhost:8787
WORKER_SECRET=<একই secret>
```
