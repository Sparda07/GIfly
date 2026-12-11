import type { ReactNode } from "react";

import SiteHeader from "@/components/site/SiteHeader";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:py-12">{children}</div>
    </>
  );
}
