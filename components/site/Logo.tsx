import Link from "next/link";

export default function Logo() {
  return (
    <Link href="/" className="group flex items-center gap-2.5" aria-label="GIFLY home">
      <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-pink-500 text-white shadow-lg shadow-fuchsia-500/20 transition-transform group-hover:scale-105">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M7.2 6.5A7.5 7.5 0 1 1 4.8 12" />
          <path d="M4.5 5.2v4h4" />
          <path d="m10 8.7 5 3.3-5 3.3V8.7Z" fill="currentColor" stroke="none" />
        </svg>
      </span>
      <span className="text-[17px] font-bold tracking-tight">GIFLY</span>
    </Link>
  );
}
