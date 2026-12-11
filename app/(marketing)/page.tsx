import Link from "next/link";
import { ArrowRight, Crop, Gauge, Scissors, ShieldCheck, Smartphone, Sparkles } from "lucide-react";

import Downloader from "./_components/Downloader";

const features = [
  { Icon: Gauge, title: "Up to 1080p", text: "Pick the quality you want. Video and sound are merged into one MP4." },
  { Icon: Smartphone, title: "Phone, tablet or PC", text: "Works in any browser. The file saves straight to your device." },
  { Icon: ShieldCheck, title: "No sign-up", text: "Paste a link and download. No account, no app, no watermark." },
];

const steps = [
  { n: "1", title: "Copy the link", text: "Tap Share → Copy link on YouTube, Facebook, Instagram or X." },
  { n: "2", title: "Paste & pick quality", text: "Paste it above and choose 1080p, 720p, 480p or 360p." },
  { n: "3", title: "Save the video", text: "Hit Download MP4. That's it." },
];

export default function HomePage() {
  return (
    <main>
      {/* HERO */}
      <section id="download" className="relative scroll-mt-16 overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-[-12rem] h-[32rem] w-[52rem] -translate-x-1/2 rounded-full bg-gradient-to-r from-violet-500/25 via-fuchsia-500/20 to-pink-500/25 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgb(127_127_127/0.07)_1px,transparent_1px),linear-gradient(to_bottom,rgb(127_127_127/0.07)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_70%)]"
        />

        <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-16 text-center sm:px-6 sm:pb-28 sm:pt-24">
          <p className="mx-auto inline-flex items-center gap-2 rounded-full border border-zinc-900/10 bg-white/70 px-3.5 py-1.5 text-xs font-medium text-zinc-600 backdrop-blur dark:border-white/10 dark:bg-white/5 dark:text-zinc-300">
            <Sparkles className="size-3.5 text-fuchsia-500" aria-hidden />
            Free · No sign-up · No watermark
          </p>

          <h1 className="mx-auto mt-6 max-w-4xl text-[2.6rem] font-bold leading-[1.05] tracking-tight text-balance sm:text-6xl lg:text-7xl">
            Download any video.{" "}
            <span className="bg-gradient-to-r from-violet-500 via-fuchsia-500 to-pink-500 bg-clip-text text-transparent">
              Make perfect GIFs.
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-base text-zinc-600 sm:text-lg dark:text-zinc-400">
            Save videos from YouTube, Facebook, Instagram and X in seconds — on your phone or computer.
          </p>

          <div className="mt-10">
            <Downloader />
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="mx-auto grid max-w-6xl gap-4 px-4 sm:grid-cols-3 sm:px-6">
        {features.map(({ Icon, title, text }) => (
          <div
            key={title}
            className="rounded-2xl border border-zinc-900/[0.08] bg-white p-6 dark:border-white/[0.08] dark:bg-white/[0.03]"
          >
            <Icon className="size-6 text-fuchsia-600 dark:text-fuchsia-400" aria-hidden />
            <h2 className="mt-4 font-semibold">{title}</h2>
            <p className="mt-1.5 text-sm leading-6 text-zinc-600 dark:text-zinc-400">{text}</p>
          </div>
        ))}
      </section>

      {/* HOW IT WORKS */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
        <h2 className="text-center text-3xl font-bold tracking-tight sm:text-4xl">How it works</h2>
        <ol className="mt-10 grid gap-6 sm:grid-cols-3">
          {steps.map((s) => (
            <li key={s.n} className="flex gap-4">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-zinc-900 text-sm font-bold text-white dark:bg-white dark:text-zinc-900">
                {s.n}
              </span>
              <div>
                <h3 className="font-semibold">{s.title}</h3>
                <p className="mt-1 text-sm leading-6 text-zinc-600 dark:text-zinc-400">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* GIF MAKER BAND */}
      <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-zinc-900 px-6 py-12 text-white sm:px-12 sm:py-16 dark:bg-white/[0.04] dark:ring-1 dark:ring-white/10">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-gradient-to-br from-violet-500/40 via-fuchsia-500/30 to-pink-500/30 blur-3xl"
          />
          <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-fuchsia-300">GIF Maker</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                Turn any clip into a crisp, HD GIF.
              </h2>
              <p className="mt-3 text-zinc-300">
                Upload a video or paste a link, trim the moment, crop the frame, and export a smooth,
                high-quality GIF. Everything runs in your browser.
              </p>
              <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-zinc-300">
                <li className="flex items-center gap-2"><Scissors className="size-4" aria-hidden /> Trim</li>
                <li className="flex items-center gap-2"><Crop className="size-4" aria-hidden /> Crop</li>
                <li className="flex items-center gap-2"><Sparkles className="size-4" aria-hidden /> HD palette</li>
              </ul>
            </div>
            <Link
              href="/dashboard"
              className="inline-flex h-12 items-center justify-center gap-2 self-start rounded-xl bg-white px-6 font-semibold text-zinc-900 transition-colors hover:bg-zinc-200 lg:self-auto"
            >
              Open GIF Maker <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
