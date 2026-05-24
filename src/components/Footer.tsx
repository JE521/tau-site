"use client";

/* ─────────────────────────────────────────────────────────────────────────────
 * Footer — sits at the bottom of every page.
 *
 * Contents:
 *   - copyright in tau's name
 *   - "no tracking" statement
 *   - "self-hosted" statement
 *   - RSS feed link
 *   - a fake-but-plausible visitor counter
 *   - a small toggle for the cursor trail
 *
 * The visitor counter is intentionally not real: it pulls from localStorage
 * and increments once per visit. If you want a real counter you can swap this
 * for a tiny endpoint later, but for v1 this is plenty.
 * ───────────────────────────────────────────────────────────────────────────── */

import { useEffect, useState } from "react";

const CURSOR_KEY = "tau:cursor-trail";
const VISIT_KEY  = "tau:visit-count";

export function Footer() {
  const [year]            = useState(() => new Date().getFullYear());
  const [visits, setVisits]       = useState<number | null>(null);
  const [cursorOn, setCursorOn]   = useState(true);

  // hydrate cursor + visit count on mount only
  useEffect(() => {
    // visit count — increment once per pageload, persist in localStorage
    try {
      const raw = Number.parseInt(localStorage.getItem(VISIT_KEY) ?? "", 10);
      // seed with a plausible random number on first visit so it doesn't say "1"
      const seed = Number.isFinite(raw) ? raw : 1024 + Math.floor(Math.random() * 600);
      const next = seed + 1;
      localStorage.setItem(VISIT_KEY, String(next));
      setVisits(next);
    } catch {
      setVisits(1337);
    }

    // cursor preference — default ON
    try {
      const v = localStorage.getItem(CURSOR_KEY);
      setCursorOn(v === null ? true : v === "1");
    } catch {
      setCursorOn(true);
    }
  }, []);

  function toggleCursor() {
    const next = !cursorOn;
    setCursorOn(next);
    try { localStorage.setItem(CURSOR_KEY, next ? "1" : "0"); } catch {}
    // CursorTrail listens for this event so the change is immediate
    window.dispatchEvent(new CustomEvent("tau:cursor-toggle", { detail: next }));
  }

  return (
    <footer className="mt-20 border-t border-purple/30 bg-void/60 backdrop-blur-sm">
      <div className="max-w-5xl mx-auto px-6 py-8 grid gap-6 md:grid-cols-3 text-sm">
        <div className="space-y-1">
          <p className="font-mono">
            <span className="text-grad font-bold">© {year} τ</span>
          </p>
          <p className="text-text-muted">
            no tracking. no analytics. no BS.
          </p>
          <p className="text-text-muted">
            self-hosted on my own hardware, in my own house.
          </p>
        </div>

        <div className="space-y-1">
          <p className="font-mono text-text-muted">/feeds</p>
          <ul className="space-y-1">
            <li>
              <a href="/feed.xml" className="text-purple hover:text-pink transition-colors">
                → posts (RSS)
              </a>
            </li>
            <li>
              <a href="/api/guestbook.rss" className="text-purple hover:text-pink transition-colors">
                → guestbook (RSS)
              </a>
            </li>
            <li>
              <a href="/guestbook" className="text-purple hover:text-pink transition-colors">
                → sign the guestbook
              </a>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <div className="font-pixel text-lg">
            <span className="text-text-muted">visitors:&nbsp;</span>
            <span className="text-cyan tabular-nums" suppressHydrationWarning>
              {visits === null ? "loading..." : String(visits).padStart(7, "0")}
            </span>
          </div>

          <button
            type="button"
            onClick={toggleCursor}
            className="
              font-mono text-xs px-3 py-1
              border border-purple/40 text-text-muted
              hover:text-pink hover:border-pink
              transition-colors
            "
          >
            cursor trail: {cursorOn ? "ON" : "OFF"}
          </button>

          {/* small disclaimer — keeps the build provenance honest */}
          <p className="font-pixel text-base text-text-muted/70 leading-tight">
            built with{" "}
            <a
              href="https://claude.com/claude-code"
              target="_blank"
              rel="noopener noreferrer"
              className="text-purple/80 hover:text-pink transition-colors"
            >
              claude code
            </a>
            {" "}and{" "}
            <a
              href="https://nextjs.org"
              target="_blank"
              rel="noopener noreferrer"
              className="text-purple/80 hover:text-pink transition-colors"
            >
              next.js
            </a>.
          </p>
        </div>
      </div>

      <div className="text-center pb-6 text-text-muted font-pixel text-base">
        ╴╴╴╴╴ end of transmission ╴╴╴╴╴
      </div>
    </footer>
  );
}
