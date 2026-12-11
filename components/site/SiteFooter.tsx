import Link from "next/link";

export default function SiteFooter() {
  return (
    <footer className="border-t border-zinc-900/[0.06] dark:border-white/[0.06]">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-8 text-sm text-zinc-500 sm:flex-row sm:px-6">
        <p>© GIFLY. Download only videos you have the right to use.</p>
        <nav className="flex gap-5">
          <Link href="/#download" className="hover:text-zinc-900 dark:hover:text-white">Downloader</Link>
          <Link href="/dashboard" className="hover:text-zinc-900 dark:hover:text-white">GIF Maker</Link>
          <Link href="/contact" className="hover:text-zinc-900 dark:hover:text-white">Contact</Link>
        </nav>
      </div>
    </footer>
  );
}
