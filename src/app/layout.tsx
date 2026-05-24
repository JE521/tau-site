import type { Metadata } from "next";
import { Inter, JetBrains_Mono, VT323 } from "next/font/google";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { CursorTrail } from "@/components/CursorTrail";
import "./globals.css";

/* Google fonts via next/font.
 *
 * - Inter:           body copy, long-form
 * - JetBrains Mono:  headlines, UI, buttons
 * - VT323:           accent / decorative — visitor counter, timestamps,
 *                    "now playing", blinkie text. Don't use for body.
 *
 * Each gets a CSS variable so globals.css can reference them.
 */
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["400", "700"],
});

const vt323 = VT323({
  variable: "--font-vt323",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  title: "τ — corner of the void",
  description:
    "tau's personal site. hardware, music, anime, shrines, screaming into the void.",
  /* RSS auto-discovery — feed readers + Firefox / Safari notice these <link>
   * tags in the page <head> and offer to subscribe. Both feeds advertised. */
  alternates: {
    types: {
      "application/rss+xml": [
        { url: "/feed.xml",          title: "τ — posts" },
        { url: "/api/guestbook.rss", title: "τ — guestbook" },
      ],
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrains.variable} ${vt323.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-void text-text">
        {/* Cursor trail script — purely decorative. Toggleable from the
            footer; preference is stored in localStorage. */}
        <CursorTrail />

        <Header />

        <main className="flex-1 w-full max-w-5xl mx-auto px-6 py-10">
          {children}
        </main>

        <Footer />
      </body>
    </html>
  );
}
