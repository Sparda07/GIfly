import type { ReactNode } from "react";
import { ClerkProvider } from "@clerk/nextjs";

import Logo from "@/components/site/Logo";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <ClerkProvider>
      <main className="flex min-h-dvh flex-col items-center justify-center gap-8 px-4 py-10">
        <Logo />
        {children}
      </main>
    </ClerkProvider>
  );
}
