import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import {
  ArrowRight,
  Crop,
  Gauge,
  Scissors,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from "lucide-react";

import {
  FacebookIcon,
  InstagramIcon,
  XIcon,
  YouTubeIcon,
} from "@/components/site/PlatformIcons";
import Downloader from "./_components/Downloader";

const features = [
  {
    Icon: Gauge,
    title: "Up to 1080p",
    text: "Pick the quality you want. Video and sound are merged into one MP4.",
  },
  {
    Icon: Smartphone,
    title: "Phone, tablet or PC",
    text: "Works in any browser. The file saves straight to your device.",
  },
  {
    Icon: ShieldCheck,
    title: "No sign-up",
    text: "Paste a link and download. No account, no app, no watermark.",
  },
];

const steps = [
  {
    n: "1",
    title: "Copy the link",
    text: "Tap Share → Copy link on YouTube, Facebook, Instagram or X.",
  },
  {
    n: "2",
    title: "Paste & pick quality",
    text: "Paste it above and choose 1080p, 720p, 480p or 360p.",
  },
  { n: "3", title: "Save the video", text: "Hit Download MP4. That's it." },
];

const tickerWords = [
  { word: "YouTube", className: "text-red-500" },
  { word: "Facebook", className: "text-blue-500" },
  { word: "Instagram", className: "text-pink-500" },
  { word: "X", className: "text-zinc-900 dark:text-white" },
];

/** `--delay` / `--tilt` feed the CSS animations in globals.css. */
const vars = (v: Record<string, string>) => v as CSSProperties;

function FloatingCard({
  className,
  delay,
  tilt,
  children,
}: {
  className: string;
  delay: string;
  tilt: string;
  children: ReactNode;
}) {
  return (
    <div
      aria-hidden
      className={`rise-in pointer-events-none absolute hidden lg:block ${className}`}
      style={vars({ "--delay": delay })}
    >
      <div
        className="float-y flex items-center gap-2.5 rounded-2xl border border-zinc-900/[0.08] bg-white/80 px-3.5 py-2.5 text-sm font-semibold shadow-xl shadow-zinc-900/[0.06] backdrop-blur dark:border-white/10 dark:bg-white/[0.06] dark:shadow-black/30"
        style={vars({ "--delay": delay, "--tilt": tilt })}
      >
        {children}
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <main>
      {/* HERO */}
      <section id="download" className="relative scroll-mt-16 overflow-hidden">
        {/* Aurora */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-[-14rem] flex justify-center"
        >
          <div className="blob-a h-[30rem] w-[40rem] rounded-full bg-violet-500/25 blur-3xl" />
          <div className="blob-b -ml-48 mt-16 h-[26rem] w-[34rem] rounded-full bg-pink-500/20 blur-3xl" />
        </div>
        {/* Grid */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgb(127_127_127/0.07)_1px,transparent_1px),linear-gradient(to_bottom,rgb(127_127_127/0.07)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_70%)]"
        />

        <FloatingCard
          className="left-[6%] top-[22%]"
          delay="500ms"
          tilt="-6deg"
        >
          <YouTubeIcon className="size-7" /> YouTube
        </FloatingCard>
        <FloatingCard
          className="right-[7%] top-[18%]"
          delay="650ms"
          tilt="5deg"
        >
          <InstagramIcon className="size-7" /> Instagram
        </FloatingCard>
        <FloatingCard className="left-[9%] top-[62%]" delay="800ms" tilt="4deg">
          <FacebookIcon className="size-7" /> Facebook
        </FloatingCard>
        <FloatingCard
          className="right-[10%] top-[58%]"
          delay="950ms"
          tilt="-4deg"
        >
          <XIcon className="size-6" /> X
        </FloatingCard>

        <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-16 text-center sm:px-6 sm:pb-28 sm:pt-24">
          <p
            className="rise-in mx-auto inline-flex items-center gap-2 rounded-full border border-zinc-900/10 bg-white/70 px-3.5 py-1.5 text-xs font-medium text-zinc-600 backdrop-blur dark:border-white/10 dark:bg-white/5 dark:text-zinc-300"
            style={vars({ "--delay": "0ms" })}
          >
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
            </span>
            Free · No sign-up · No watermark
          </p>

          <h1
            className="rise-in mx-auto mt-6 max-w-4xl text-[2.6rem] font-bold leading-[1.05] tracking-tight text-balance sm:text-6xl lg:text-7xl"
            style={vars({ "--delay": "120ms" })}
          >
            Download any video.{" "}
            <span className="text-shimmer">Make perfect GIFs.</span>
          </h1>

          <p
            className="rise-in mx-auto mt-5 max-w-xl text-base text-zinc-600 sm:text-lg dark:text-zinc-400"
            style={vars({ "--delay": "240ms" })}
          >
            <span className="sr-only">
              Save videos from YouTube, Facebook, Instagram and X in seconds.
            </span>
            <span aria-hidden>
              Save videos in seconds from{" "}
              <span className="ticker text-left font-semibold">
                <span className="ticker-track">
                  {[...tickerWords, tickerWords[0]].map((t, i) => (
                    <span key={i} className={t.className}>
                      {t.word}
                    </span>
                  ))}
                </span>
              </span>
            </span>
            <span className="block">On your phone or computer, in up to 1080p.</span>
          </p>

          <div className="rise-in mt-10" style={vars({ "--delay": "360ms" })}>
            <Downloader />
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="mx-auto grid max-w-6xl gap-4 px-4 sm:grid-cols-3 sm:px-6">
        {features.map(({ Icon, title, text }) => (
          <div
            key={title}
            className="scroll-reveal group relative rounded-2xl border border-zinc-900/[0.08] bg-white p-6 transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:border-fuchsia-500/30 hover:shadow-xl hover:shadow-fuchsia-500/[0.07] dark:border-white/[0.08] dark:bg-white/[0.03] dark:hover:border-fuchsia-400/30"
          >
            <span className="grid size-11 place-items-center rounded-xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-pink-500 text-white shadow-lg shadow-fuchsia-500/25 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6">
              <Icon className="size-5" aria-hidden />
            </span>
            <h2 className="mt-4 font-semibold">{title}</h2>
            <p className="mt-1.5 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
              {text}
            </p>
          </div>
        ))}
      </section>

      {/* HOW IT WORKS */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
        <h2 className="scroll-reveal text-center text-3xl font-bold tracking-tight sm:text-4xl">
          How it works
        </h2>
        <div className="relative mt-12">
          <div
            aria-hidden
            className="absolute left-[16%] right-[16%] top-[1.125rem] hidden h-px bg-gradient-to-r from-violet-500/0 via-fuchsia-500/50 to-pink-500/0 sm:block"
          />
          <ol className="relative grid gap-8 sm:grid-cols-3 sm:gap-6">
            {steps.map((s) => (
              <li
                key={s.n}
                className="scroll-reveal relative flex flex-col items-center text-center"
              >
                <span className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-violet-500 via-fuchsia-500 to-pink-500 text-sm font-bold text-white shadow-lg shadow-fuchsia-500/30 ring-4 ring-[#fafafa] dark:ring-[#0b0a0f]">
                  {s.n}
                </span>
                <h3 className="mt-4 font-semibold">{s.title}</h3>
                <p className="mt-1 max-w-xs text-sm leading-6 text-zinc-600 dark:text-zinc-400">
                  {s.text}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* GIF MAKER BAND */}
      <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        <div className="scroll-reveal relative overflow-hidden rounded-3xl bg-zinc-900 px-6 py-12 text-white sm:px-12 sm:py-16 dark:bg-white/[0.04] dark:ring-1 dark:ring-white/10">
          <div
            aria-hidden
            className="blob-a pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-gradient-to-br from-violet-500/40 via-fuchsia-500/30 to-pink-500/30 blur-3xl"
          />
          <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-fuchsia-300">
                GIF Maker
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
                Turn any clip into a crisp, HD GIF.
              </h2>
              <p className="mt-3 text-zinc-300">
                Upload a video or paste a link, trim the moment, crop the frame,
                and export a smooth, high-quality GIF. Everything runs in your
                browser.
              </p>
              <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-zinc-300">
                <li className="flex items-center gap-2">
                  <Scissors className="size-4" aria-hidden /> Trim
                </li>
                <li className="flex items-center gap-2">
                  <Crop className="size-4" aria-hidden /> Crop
                </li>
                <li className="flex items-center gap-2">
                  <Sparkles className="size-4" aria-hidden /> HD palette
                </li>
              </ul>
            </div>
            <Link
              href="/dashboard"
              className="group inline-flex h-12 items-center justify-center gap-2 self-start rounded-xl bg-white px-6 font-semibold text-zinc-900 transition-colors hover:bg-zinc-200 lg:self-auto"
            >
              Open GIF Maker{" "}
              <ArrowRight
                className="size-4 transition-transform group-hover:translate-x-1"
                aria-hidden
              />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
