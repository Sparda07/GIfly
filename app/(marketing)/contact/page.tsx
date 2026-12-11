import type { Metadata } from "next";
import { Mail, Phone } from "lucide-react";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch with the GIFLY team.",
};

const contacts = [
  {
    label: "Email",
    value: "ismailhossain.creates@gmail.com",
    href: "mailto:ismailhossain.creates@gmail.com",
    Icon: Mail,
  },
  {
    label: "Phone",
    value: "01989771737",
    href: "tel:01989771737",
    Icon: Phone,
  },
];

export default function ContactPage() {
  return (
    <main className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 -top-40 mx-auto h-80 max-w-3xl rounded-full bg-gradient-to-r from-violet-500/20 via-fuchsia-500/20 to-pink-500/20 blur-3xl"
      />
      <section className="relative mx-auto max-w-3xl px-4 py-20 text-center sm:px-6 sm:py-28">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-fuchsia-600 dark:text-fuchsia-400">
          Contact
        </p>
        <h1 className="mt-4 text-4xl font-bold tracking-tight text-balance sm:text-5xl">
          Questions, ideas or problems? <span className="text-zinc-500">We&apos;re here.</span>
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-zinc-600 dark:text-zinc-400">
          Need help with a download, found a bug, or want a new feature? Reach out and we&apos;ll get
          back to you as soon as possible.
        </p>

        <div className="mt-12 grid gap-4 text-left sm:grid-cols-2">
          {contacts.map(({ label, value, href, Icon }) => (
            <a
              key={label}
              href={href}
              className="group flex items-center gap-4 rounded-2xl border border-zinc-900/[0.08] bg-white p-5 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-fuchsia-500/5 dark:border-white/[0.08] dark:bg-white/[0.03]"
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-fuchsia-500/10 text-fuchsia-600 dark:text-fuchsia-400">
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  {label}
                </span>
                <span className="mt-0.5 block truncate font-medium">{value}</span>
              </span>
            </a>
          ))}
        </div>
      </section>
    </main>
  );
}
