import type { ReactNode } from "react";
import { ClerkProvider } from "@clerk/nextjs";

import AuthButtons from "@/components/site/AuthButtons";
import SiteHeader from "@/components/site/SiteHeader";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <ClerkProvider>
      <SiteHeader actions={<AuthButtons />} />
      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:py-12">{children}</div>
    </ClerkProvider>
  );
}
