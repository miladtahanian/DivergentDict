import type { Metadata, Viewport } from "next";
import { IntlProvider } from "@/components/providers/intl-provider";
import { AuthSessionProvider } from "@/components/providers/auth-session-provider";
import { Providers } from "./providers";
import { getSiteUrl } from "@/lib/seo";
import { withBasePath } from "@/lib/base-path";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: "Divergent — Think Beyond Words",
    template: "%s · Divergent",
  },
  description:
    "A bilingual English learning workspace: dictionary, vocabulary, spaced repetition, quizzes, reading and writing.",
  applicationName: "Divergent",
  manifest: withBasePath("/manifest.webmanifest"),
  icons: {
    icon: [
      { url: withBasePath("/icons/icon.svg"), type: "image/svg+xml" },
      { url: withBasePath("/icons/icon-192.png"), sizes: "192x192", type: "image/png" },
      { url: withBasePath("/icons/icon-512.png"), sizes: "512x512", type: "image/png" },
    ],
    apple: withBasePath("/icons/apple-touch-icon.png"),
  },
  appleWebApp: {
    capable: true,
    title: "Divergent",
    statusBarStyle: "default",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8f9fc" },
    { media: "(prefers-color-scheme: dark)", color: "#111219" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <body className="min-h-dvh">
        <IntlProvider>
          <AuthSessionProvider>
            <Providers>{children}</Providers>
          </AuthSessionProvider>
        </IntlProvider>
      </body>
    </html>
  );
}
