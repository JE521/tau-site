/* 404. With personality. */

import Link from "next/link";

export const metadata = { title: "404 — corner of the void" };

/* Block-letter "404" hand-laid for monospace.
 * Every line is exactly 26 characters wide. Don't add stray whitespace —
 * any extra space will throw the alignment off in monospace rendering. */
const ASCII = [
  "  _  _    ___    _  _    ",
  " | || |  / _ \\  | || |   ",
  " | || |_| | | | | || |_  ",
  " |__   _| | | | |__   _| ",
  "    | | | |_| |    | |   ",
  "    |_|  \\___/     |_|   ",
].join("\n");

export default function NotFound() {
  return (
    <div className="text-center py-16">
      {/* The art is inline-block + text-align:left so the block stays a
          rectangle but the whole rectangle is centered in its parent. */}
      <pre
        aria-hidden
        className="
          font-mono text-pink text-sm md:text-base
          inline-block text-left
          glow-text-pink leading-tight
        "
      >
        {ASCII}
      </pre>

      {/* "(signal lost)" gets its own centered line — no more awkward
          right-justified hangover. */}
      <p className="mt-2 font-pixel text-lg text-pink/80">
        ( signal lost )
      </p>

      <h1 className="mt-8 font-mono font-bold text-3xl md:text-4xl">
        <span className="text-grad glow-text">404 — broken pipe</span>
      </h1>

      <p className="mt-4 max-w-md mx-auto text-text/90">
        you found a corner of the void that doesn&rsquo;t exist. it&rsquo;s
        either gone, never was, or i fat-fingered the route in the nav.
      </p>

      <div className="mt-8 flex justify-center gap-3 font-mono text-sm">
        <Link
          href="/"
          className="px-4 py-2 border border-purple/50 hover:border-pink hover:text-pink transition-colors"
        >
          ← back to /
        </Link>
        <Link
          href="/now"
          className="px-4 py-2 border border-purple/50 hover:border-pink hover:text-pink transition-colors"
        >
          /now
        </Link>
        <Link
          href="/guestbook"
          className="px-4 py-2 border border-purple/50 hover:border-pink hover:text-pink transition-colors"
        >
          /guestbook
        </Link>
      </div>

      <p className="mt-12 font-pixel text-base text-text-muted">
        EOF · connection reset by peer
      </p>
    </div>
  );
}
