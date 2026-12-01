import type { Metadata } from "next";
import "./globals.css";
import { LocaleProvider } from "@/shared/layout/locale-provider/locale-provider";
import { SkipLink } from "@/shared/layout/skip-link/skip-link";

export const metadata: Metadata = {
  title: { default: "BLUEPRINT", template: "%s | BLUEPRINT" },
  description: "Your English learning space. Build confidence through practical English.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-US">
      {/* Grammarly may add attributes to body before React hydrates. */}
      <body suppressHydrationWarning>
        <LocaleProvider><SkipLink/>{children}</LocaleProvider>
      </body>
    </html>
  );
}
