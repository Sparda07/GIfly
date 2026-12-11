# Media worker: Oracle Cloud Always Free-এ চালানো

এই worker ভিডিও ডাউনলোডের কাজ করে (`yt-dlp` + `ffmpeg`)। Oracle-এর Always Free VM-এ এটা বিনা খরচে ২৪ ঘণ্টা চলবে।

সময় লাগবে আনুমানিক ৩০ থেকে ৪৫ মিনিট।

---

## ১. অ্যাকাউন্ট খোলা

1. https://www.oracle.com/cloud/free/ এ যান, তারপর **Start for free**।
2. তথ্য দিন। কার্ড চাইবে শুধু যাচাইয়ের জন্য, Always Free জিনিসে টাকা কাটবে না।
3. **Home Region** বেছে নিন। পরে আর বদলানো যায় না।
   - কাছের region নিন, যেমন Singapore বা Mumbai।
   - কোনো region-এ ARM মেশিন না পেলে নিচের ২.৪ দেখুন।

## ২. VM (সার্ভার) বানানো

1. Menu → **Compute → Instances → Create instance**।
2. **Image:** Ubuntu 24.04।
3. **Shape:** *Change shape* → **Ampere** → `VM.Standard.A1.Flex`, **1 OCPU, 6 GB RAM**। পাশে "Always Free-eligible" লেখা থাকবে।
4. "Out of capacity" দেখালে দুটো পথ আছে:
   - কয়েক ঘণ্টা পর আবার চেষ্টা করুন।
   - অথবা `VM.Standard.E2.1.Micro` (AMD, 1GB) নিন। এটা দুর্বল, কিন্তু চলবে।
5. **Add SSH keys** → *Generate a key pair* → **Save private key** (ফাইলটা যত্নে রাখুন)।
6. **Create**। কয়েক মিনিট পর **Public IP address** দেখাবে, ধরুন `140.238.10.20`।

## ৩. পোর্ট খোলা (80 আর 443)

**Oracle-এর দিকে:**
1. Instance পেজে **Subnet**-এর লিংকে ক্লিক করুন → **Security Lists** → Default Security List।
2. **Add Ingress Rules**, প্রতিটা আলাদা করে:
   - Source CIDR `0.0.0.0/0`, TCP, Destination port `80`
   - Source CIDR `0.0.0.0/0`, TCP, Destination port `443`

**সার্ভারের ভেতরে (Ubuntu-র নিজস্ব firewall):** নিচের SSH ধাপের পর চালাবেন।

```bash
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 80 -j ACCEPT
sudo iptables -I INPUT 6 -m state --state NEW -p tcp --dport 443 -j ACCEPT
sudo netfilter-persistent save
```

## ৪. সার্ভারে ঢোকা (SSH)

Windows PowerShell-এ:

```powershell
ssh -i C:\path\to\ssh-key.key ubuntu@140.238.10.20
```

("permissions too open" error এলে key ফাইলে Right-click → Properties → Security-তে শুধু নিজের user রাখুন।)

তারপর উপরের iptables কমান্ড তিনটা চালান।

## ৫. Docker ইনস্টল

```bash
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker ubuntu
exit
```

তারপর আবার SSH দিয়ে ঢুকুন, যাতে docker group কাজ করে।

## ৬. কোড আনা

GitHub-এ repo থাকলে:

```bash
git clone https://github.com/<আপনার-username>/<repo>.git gifly
cd gifly/services/media-worker
```

Repo private হলে GitHub একটা Personal Access Token চাইবে।

GitHub না থাকলে আপনার PC থেকে ফোল্ডারটা কপি করুন:

```powershell
scp -i C:\path\to\ssh-key.key -r E:\SaaS\links\services\media-worker ubuntu@140.238.10.20:~/media-worker
```

## ৭. Settings (.env)

```bash
cp .env.example .env
openssl rand -hex 32     # এটা যে লম্বা লেখা দেবে, সেটাই আপনার secret
nano .env
```

`.env`-এ লিখুন:

```
WORKER_SECRET=<উপরের secret>
ALLOWED_ORIGIN=https://<আপনার-সাইট>.vercel.app
DOMAIN=140-238-10-20.sslip.io
```

`DOMAIN` হলো আপনার IP-র ডট (.) বদলে ড্যাশ (-) দিয়ে, শেষে `.sslip.io`। এটা একটা ফ্রি ডোমেইন। এর জন্য Caddy নিজে থেকে HTTPS certificate নিয়ে নেবে।

সেভ করতে `Ctrl+O`, Enter, তারপর বের হতে `Ctrl+X`।

## ৮. চালু করা

```bash
docker compose up -d --build
```

প্রথমবার ৫ থেকে ১০ মিনিট লাগতে পারে। তারপর পরীক্ষা করুন:

```bash
curl https://140-238-10-20.sslip.io/
# {"status":"ok"} এলে সব ঠিক
```

## ৯. Vercel-এ জানানো

Vercel → আপনার প্রজেক্ট → **Settings → Environment Variables**:

| Name | Value |
|---|---|
| `WORKER_URL` | `https://140-238-10-20.sslip.io` |
| `WORKER_SECRET` | ধাপ ৭-এর একই secret |

তারপর **Deployments → Redeploy**।

## ১০. দেখাশোনা

YouTube আর অন্য সাইটগুলো প্রায়ই বদলায়, তাই মাসে একবার (বা ডাউনলোড না চললে) yt-dlp আপডেট করুন:

```bash
cd ~/gifly/services/media-worker   # অথবা ~/media-worker
docker compose build --pull --no-cache worker && docker compose up -d
```

Log দেখতে: `docker compose logs -f worker`

## সমস্যা হলে

- **YouTube বলে "bot"/"Sign in to confirm":** YouTube Oracle-এর IP block করছে।
  - Facebook, Instagram আর X তবুও চলবে।
  - YouTube-এর জন্য [RUN-ON-PC.md](RUN-ON-PC.md) দেখুন। নিজের PC-র ঘরের ইন্টারনেট YouTube block করে না।
- **`curl` কাজ করে না:** ধাপ ৩-এর দুই জায়গাতেই পোর্ট খোলা হয়েছে কিনা দেখুন।
- **সাইটে "Downloader is temporarily offline":** Vercel-এর `WORKER_URL`/`WORKER_SECRET` ঠিক আছে কিনা দেখুন, আর redeploy করেছেন কিনা।
