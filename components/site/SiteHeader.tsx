import Link from "next/link";

import ThemeToggle from "@/components/theme/ThemeToggle";
import type { ReactNode } from "react";
import Logo from "./Logo";

const linkClass =
  "hidden rounded-xl px-3 py-2 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-900/5 hover:text-zinc-900 sm:block dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white";

/** `actions` renders at the right edge; defaults to an "Open GIF Maker" button (no auth JS). */
export default function SiteHeader({ actions }: { actions?: ReactNode }) {
  return (
    <header className="sticky top-0 z-40 border-b border-zinc-900/[0.06] bg-white/75 backdrop-blur-xl dark:border-white/[0.06] dark:bg-[#0b0a0f]/75">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-1 sm:gap-2" aria-label="Main">
          <Link href="/#download" className={linkClass}>
            Downloader
          </Link>
          <Link href="/dashboard" className={linkClass}>
            GIF Maker
          </Link>
          <Link href="/contact" className={linkClass}>
            Contact
          </Link>
          <ThemeToggle />
          {actions ?? (
            <Link
              href="/dashboard"
              className="inline-flex h-10 items-center rounded-xl bg-zinc-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              <span className="sm:hidden">GIFs</span>
              <span className="hidden sm:inline">Open GIF Maker</span>
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
