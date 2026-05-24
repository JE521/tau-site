/* ─────────────────────────────────────────────────────────────────────────────
 * Header — the site's identity strip + primary nav.
 *
 * Layout:
 *   ┌──────────────────────────────────────────────────────────┐
 *   │ τ                                            [grid floor] │
 *   │ tagline · in VT323                                        │
 *   ├──────────────────────────────────────────────────────────┤
 *   │ Home · Now · Projects · ... (nav)                         │
 *   └──────────────────────────────────────────────────────────┘
 *
 * The grid floor is the perspective-projected lines you see on vaporwave
 * album covers. It's painted by CSS in globals.css (.grid-floor) and
 * positioned absolutely so it bleeds out of the bottom of the header.
 * ───────────────────────────────────────────────────────────────────────────── */

import Link from "next/link";
import { Nav } from "./Nav";

export function Header() {
  return (
    <header className="relative z-30 border-b border-purple/30">
      {/*
        Decorative layer.
        Wrapped in its own absolutely-positioned, overflow-clipped container so
        the glow blobs and the perspective grid floor stay inside the header
        bounds — but the actual content (nav, dropdowns) sits OUTSIDE this
        wrapper and can therefore overflow freely. This is why the nav
        dropdowns can extend below the header without getting clipped.
      */}
      <div
        aria-hidden
        className="absolute inset-0 overflow-hidden pointer-events-none"
      >
        {/* the perspective grid floor */}
        <div className="grid-floor" />

        {/* soft glow blobs — atmosphere without competing with content */}
        <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-pink/10 blur-3xl" />
        <div className="absolute -top-24 -left-24 w-80 h-80 rounded-full bg-purple/15 blur-3xl" />
      </div>

      <div className="relative z-10 max-w-5xl mx-auto px-6 pt-10 pb-6">
        {/* identity row */}
        <div className="flex items-end justify-between gap-6 flex-wrap">
          <div>
            <Link
              href="/"
              className="inline-block font-mono font-bold tracking-tight"
            >
              <span className="text-6xl text-grad glow-text leading-none">
                τ
              </span>
              <span className="text-text-muted text-sm ml-3 align-baseline">
                /tau/
              </span>
            </Link>

            <p className="mt-2 font-pixel text-xl text-purple">
              Engineer &middot; Creator &middot; Musician
            </p>
          </div>

          {/* "live" indicator — feels like an IRC client status pip */}
          <div className="font-pixel text-text-muted text-lg leading-none pb-2 select-none">
            <span
              aria-hidden
              className="inline-block w-2.5 h-2.5 rounded-full bg-pink shadow-glow-pink mr-2 blink align-middle"
            />
            <span className="align-middle">online &nbsp;//&nbsp; somewhere in the void</span>
          </div>
        </div>

        <hr className="divider mt-6 mb-4" />

        <Nav />
      </div>
    </header>
  );
}
