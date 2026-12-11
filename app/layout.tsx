import type { Metadata, Viewport } from "next";
import { Roboto_Flex } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";

import { themeScript } from "@/components/theme/theme-script";
import "./globals.css";

const robotoFlex = Roboto_Flex({
  variable: "--font-roboto-flex",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "GIFLY — Free video downloader & HD GIF maker",
    template: "%s · GIFLY",
  },
  description:
    "Download videos from YouTube, Facebook, Instagram and X for free, and turn any clip into a high-quality GIF.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafafa" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0a0f" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <ClerkProvider>
      <html lang="en" className={`${robotoFlex.variable} dark`} suppressHydrationWarning>
        <head>
          <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        </head>
        <body className="flex min-h-dvh flex-col">{children}</body>
      </html>
    </ClerkProvider>
  );
}
