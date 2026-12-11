# Hugging Face-এ ফ্রি worker (কার্ড লাগে না)

ভিডিও ডাউনলোডারের worker (yt-dlp + ffmpeg) Hugging Face-এর ফ্রি Docker Space-এ চলে।
কার্ড লাগে না, পিসি চালু রাখতে হয় না, আর লিংক স্থায়ী থাকে।

**সীমাবদ্ধতা:**
- YouTube ক্লাউড সার্ভার থেকে আসা অনুরোধ প্রায়ই আটকে দেয়। Facebook, Instagram আর X সাধারণত চলে।
- অনেকক্ষণ কেউ ব্যবহার না করলে Space ঘুমিয়ে যায়। তখন প্রথম অনুরোধে একটু সময় লাগে।

## ১. টোকেন রাখুন (একবারই)

1. https://huggingface.co/join থেকে ফ্রি অ্যাকাউন্ট খুলুন।
2. **Settings → Access Tokens → Create new token** থেকে একটা টোকেন বানান। ধরন দিন **Write**।
3. প্রজেক্টের মূল ফোল্ডারে (যেখানে `package.json` আছে) `.hf-token` নামে একটা ফাইল বানান।
4. ফাইলে শুধু টোকেনটা পেস্ট করে সেভ করুন। টোকেনটা `hf_...` দিয়ে শুরু হয়।

এই ফাইল git-এ যায় না। কাউকে দেখাবেন না, চ্যাটেও পেস্ট করবেন না।

## ২. Deploy

```
npm run deploy:hf
```

সাইটের ঠিকানা আগে থেকে জানা থাকলে, শুধু সেই সাইট থেকে আসা অনুরোধ নিতে চাইলে এটা চালান:

```
ALLOWED_ORIGIN=https://your-site.vercel.app npm run deploy:hf
```

স্ক্রিপ্টটা এই কাজগুলো করে:

1. Space তৈরি করে (`gifly-worker`)।
2. একটা গোপন `WORKER_SECRET` বানিয়ে Space-এ বসায় আর `.worker-secret` ফাইলে রাখে।
3. কোড আপলোড করে।
4. worker-এর লিংক দেখায় আর সেটা `.worker-url` ফাইলে রাখে।

প্রথমবার build হতে ৫–১০ মিনিট লাগে। Space পেজে **Running** লেখা এলে বুঝবেন worker চালু হয়েছে।

## ৩. Vercel-এ বসান

**Vercel → Project → Settings → Environment Variables:**

- `WORKER_URL` = `.worker-url` ফাইলের লিংক
- `WORKER_SECRET` = `.worker-secret` ফাইলের লেখা

তারপর **Redeploy** করুন।

## আপডেট

worker-এর কোড বদলালে আবার `npm run deploy:hf` চালালেই আপডেট হয়ে যায়।
