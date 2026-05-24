"use client";

/* ─────────────────────────────────────────────────────────────────────────────
 * Nav — horizontal menu with hover-activated dropdowns.
 *
 * Three group kinds:
 *   - "link":      simple link, no dropdown
 *   - "menu":      hover dropdown only, no top-level link (e.g. Shrines)
 *   - "linkMenu":  clickable label + hover dropdown for secondary destinations
 *                  (Home → void, Projects → archive, etc.)
 *
 * Open/close state is in REACT, not CSS :hover. Reason: with Next.js
 * client-side navigation, clicking a dropdown item navigates the page
 * without firing a `mouseleave` event on the dropdown panel — so a pure
 * CSS hover would leave the menu visibly stuck open until the next click.
 * Tracking it in state lets us close it explicitly on every route change.
 *
 * The hover behavior still works the same way visually because we set the
 * open state on `mouseenter` and clear it on `mouseleave`. The bridge
 * (pt-1 on the panel wrapper) keeps the cursor inside the parent <li> as
 * it travels from trigger into the menu.
 *
 * Keyboard: focus-within keeps the menu open while a child has focus.
 * Escape closes (handled below). Submenu links are tabbable.
 * ───────────────────────────────────────────────────────────────────────────── */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import shrinesIndex from "@/data/shrines.json";
import albumsIndex  from "@/data/albums.json";

type Item = {
  href: string;
  label: string;
  /** Plain <a> instead of <Link> — for raw HTML targets (shrines etc) that
   * aren't Next routes. Next's Link does client-side routing those URLs
   * don't participate in. */
  external?: boolean;
};

type Group =
  | { kind: "link"; href: string; label: string }
  | { kind: "menu"; label: string; items: Item[] }
  | { kind: "linkMenu"; label: string; href: string; items: Item[] };

const NAV: Group[] = [
  {
    kind: "linkMenu",
    label: "Home",
    href: "/",
    items: [
      { href: "/void", label: "void" },
      { href: "/now",  label: "now" },
    ],
  },
  {
    kind: "linkMenu",
    label: "Projects",
    href: "/projects",
    items: [
      { href: "/projects/archive", label: "archive" },
    ],
  },
  {
    kind: "linkMenu",
    label: "Videos",
    href: "/videos",
    items: [
      { href: "/videos/archive", label: "archive" },
    ],
  },
  {
    kind: "linkMenu",
    label: "Entertainment",
    href: "/entertainment",
    items: [
      { href: "/entertainment/archive", label: "completed" },
    ],
  },
  {
    kind: "linkMenu",
    label: "Gallery",
    href: "/gallery",
    // auto-populated from public/images/<album>/ by scripts/index-albums.mjs
    items: (albumsIndex as Array<{ slug: string; label: string; href: string }>)
      .map((a) => ({ href: a.href, label: a.label })),
  },
  { kind: "link", href: "/music", label: "Music" },
  {
    kind: "menu",
    label: "Shrines",
    // auto-populated from public/shrine/*.html by scripts/index-shrines.mjs
    items: (shrinesIndex as Array<{ slug: string; label: string; href: string }>)
      .map((s) => ({ href: s.href, label: s.label, external: true })),
  },
  { kind: "link", href: "/socials",   label: "Socials" },
  { kind: "link", href: "/links",     label: "Links" },
  { kind: "link", href: "/guestbook", label: "Guestbook" },
];

export function Nav() {
  const pathname = usePathname();
  // which dropdown is open right now (by label), or null
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  // Any route change closes the dropdown. This is the fix for the
  // "dropdown stays open after I click a link" bug.
  useEffect(() => {
    setOpenMenu(null);
  }, [pathname]);

  // Escape key also closes
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpenMenu(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <nav aria-label="Primary">
      <ul className="flex items-center gap-x-0.5 font-mono text-sm whitespace-nowrap">
        {NAV.map((g, i) => {
          if (g.kind === "link") {
            const active = isActive(g.href);
            return (
              <li key={`${g.href}-${i}`}>
                <Link href={g.href} className={triggerClass(active)}>
                  {g.label}
                </Link>
              </li>
            );
          }

          const triggerHref = g.kind === "linkMenu" ? g.href : null;
          const anyActive =
            (triggerHref && isActive(triggerHref)) ||
            g.items.some((it) => isActive(it.href));
          const isOpen = openMenu === g.label;

          return (
            <li
              key={`${g.label}-${i}`}
              className="relative"
              onMouseEnter={() => setOpenMenu(g.label)}
              onMouseLeave={() => setOpenMenu(null)}
              onFocus={() => setOpenMenu(g.label)}
              // Blur fires when focus leaves any descendant. We check with
              // a microtask so the new focus target has time to settle.
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                  setOpenMenu(null);
                }
              }}
            >
              {triggerHref ? (
                <Link
                  href={triggerHref}
                  className={triggerClass(!!anyActive, true)}
                  aria-haspopup="menu"
                  aria-expanded={isOpen}
                  onClick={() => setOpenMenu(null)}
                >
                  {g.label}
                  <Caret />
                </Link>
              ) : (
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={isOpen}
                  className={triggerClass(!!anyActive, true)}
                >
                  {g.label}
                  <Caret />
                </button>
              )}

              {/* The dropdown panel.
                  - top: 100% sits flush against the trigger so there's no gap.
                  - pt-1 = invisible bridge under the trigger so the cursor
                    can travel into the panel without crossing dead space. */}
              <div
                className={[
                  "absolute left-0 top-full pt-1 z-50",
                  "transition-opacity duration-150",
                  isOpen ? "opacity-100" : "opacity-0 pointer-events-none",
                ].join(" ")}
                aria-hidden={!isOpen}
              >
                <ul
                  className="min-w-[14rem] bg-surface border border-purple/40 shadow-glow py-1"
                  role="menu"
                >
                  {g.items.map((it) => {
                    const active = isActive(it.href);
                    const cls = [
                      "block px-4 py-2 text-sm transition-colors",
                      active
                        ? "text-pink bg-surface-2"
                        : "text-text hover:text-pink hover:bg-surface-2",
                    ].join(" ");
                    return (
                      <li key={it.href} role="none">
                        {it.external ? (
                          <a
                            role="menuitem"
                            href={it.href}
                            tabIndex={isOpen ? 0 : -1}
                            className={cls}
                            onClick={() => setOpenMenu(null)}
                          >
                            {it.label}
                          </a>
                        ) : (
                          <Link
                            role="menuitem"
                            href={it.href}
                            tabIndex={isOpen ? 0 : -1}
                            className={cls}
                            onClick={() => setOpenMenu(null)}
                          >
                            {it.label}
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function Caret() {
  return <span aria-hidden className="text-xs opacity-70 ml-0.5">▾</span>;
}

function triggerClass(active: boolean, isDropdown = false): string {
  const base =
    "px-2 py-2 inline-flex items-center gap-0.5 transition-colors border-b-2";
  if (active) return `${base} text-pink border-pink`;
  // No CSS-driven hover state on dropdown triggers — React controls it now.
  return `${base} text-text border-transparent hover:text-pink hover:border-purple/60`;
}
