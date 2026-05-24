"use client";

/* ─────────────────────────────────────────────────────────────────────────────
 * GuestbookClient — the live form + entry list on /guestbook.
 *
 * Fetches GET /api/guestbook on mount, POSTs there on submit. The API base
 * URL is configurable via NEXT_PUBLIC_API_BASE so the same code works in:
 *   dev:  NEXT_PUBLIC_API_BASE=http://localhost:3001/api  (in .env.local)
 *   prod: NEXT_PUBLIC_API_BASE=/api  (default — Traefik routes /api → guestbook-api)
 *
 * The `hp` (honeypot) field is hidden via CSS. Real humans don't fill it.
 * Bots that auto-fill every field will set it and the server will silently
 * drop their submission.
 *
 * Why client component: the static export builds an HTML shell with no
 * entries; the browser fetches and hydrates them. This keeps the page in
 * the static export pipeline (no server runtime needed) while still
 * showing live data.
 * ───────────────────────────────────────────────────────────────────────────── */

import { useEffect, useState, type FormEvent } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "/api";

type Entry = {
  id: number;
  name: string;
  message: string;
  created_at: string;
};

type Status =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "ok" }
  | { kind: "error"; msg: string };

export function GuestbookClient() {
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  // initial load
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${API_BASE}/guestbook`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!cancelled) setEntries(data.entries ?? []);
      } catch (e) {
        if (!cancelled) {
          setLoadError(e instanceof Error ? e.message : "could not load entries");
        }
      }
    })();
    return () => { cancelled = true; };
  }, []);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const payload = {
      name:    String(fd.get("name")    || "").trim(),
      message: String(fd.get("message") || "").trim(),
      hp:      String(fd.get("hp")      || ""),  // honeypot
    };

    if (!payload.name || !payload.message) {
      setStatus({ kind: "error", msg: "name and message are required." });
      return;
    }

    setStatus({ kind: "loading" });
    try {
      const res = await fetch(`${API_BASE}/guestbook`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `HTTP ${res.status}`);
      }
      setStatus({ kind: "ok" });
      form.reset();

      // refresh entries
      const r = await fetch(`${API_BASE}/guestbook`);
      const data = await r.json();
      setEntries(data.entries ?? []);
    } catch (e) {
      setStatus({
        kind: "error",
        msg: e instanceof Error ? e.message : "could not submit",
      });
    }
  }

  return (
    <div className="space-y-10">
      {/* ─── the form ─────────────────────────────────────────────────────── */}
      <form
        onSubmit={onSubmit}
        className="border border-purple/30 bg-surface/60 p-5 space-y-4"
      >
        <h2 className="font-mono font-bold text-xl text-pink">
          <span className="text-text-muted">›</span> leave a note
        </h2>

        <label className="block">
          <span className="block font-mono text-sm text-text-muted mb-1">name</span>
          <input
            name="name"
            type="text"
            required
            maxLength={64}
            autoComplete="name"
            className="w-full bg-void border border-purple/40 text-text px-3 py-2 font-mono focus:border-pink outline-none"
          />
        </label>

        <label className="block">
          <span className="block font-mono text-sm text-text-muted mb-1">message</span>
          <textarea
            name="message"
            required
            maxLength={1000}
            rows={4}
            className="w-full bg-void border border-purple/40 text-text px-3 py-2 font-mono focus:border-pink outline-none resize-y"
          />
        </label>

        {/* honeypot — hidden from humans, tempting for bots. Tabindex -1 and
            autocomplete off so real keyboard users don't tab into it. */}
        <div
          aria-hidden="true"
          style={{ position: "absolute", left: "-9999px", width: 1, height: 1, overflow: "hidden" }}
        >
          <label>
            don&rsquo;t fill this in
            <input
              name="hp"
              type="text"
              tabIndex={-1}
              autoComplete="off"
            />
          </label>
        </div>

        <div className="flex items-center gap-4">
          <button
            type="submit"
            disabled={status.kind === "loading"}
            className="
              font-mono font-bold text-sm px-4 py-2
              border border-pink text-pink
              hover:bg-pink hover:text-void hover:shadow-glow-pink
              disabled:opacity-50 disabled:cursor-not-allowed
              transition-all
            "
          >
            {status.kind === "loading" ? "sending..." : "▸ post"}
          </button>

          {status.kind === "ok"    && <span className="font-pixel text-base text-cyan">✓ posted, thanks!</span>}
          {status.kind === "error" && <span className="font-pixel text-base text-pink">✕ {status.msg}</span>}
        </div>

        <p className="text-xs text-text-muted font-mono pt-2 border-t border-purple/20">
          rate-limited to 3 posts per hour per IP. no tracking — only a one-way
          hash of your IP is stored alongside the entry for moderation.
        </p>
      </form>

      {/* ─── entries ──────────────────────────────────────────────────────── */}
      <section>
        <h2 className="font-mono font-bold text-xl text-pink mb-4">
          <span className="text-text-muted">›</span> the wall
        </h2>

        {loadError && (
          <p className="font-mono text-sm text-pink border border-pink/40 p-3 mb-4">
            could not reach the guestbook service ({loadError}). is the API up?
          </p>
        )}

        {entries === null && !loadError && (
          <p className="font-pixel text-base text-text-muted italic">loading...</p>
        )}

        {entries && entries.length === 0 && (
          <p className="font-pixel text-base text-text-muted italic">
            no notes yet. be the first.
          </p>
        )}

        {entries && entries.length > 0 && (
          <ol className="space-y-4">
            {entries.map((e) => (
              <li
                key={e.id}
                className="border-l-2 border-purple/60 pl-4"
              >
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 mb-1">
                  <span className="font-mono font-bold text-text">{e.name}</span>
                  <time
                    dateTime={e.created_at}
                    className="font-pixel text-base text-text-muted tabular-nums"
                  >
                    {formatDate(e.created_at)}
                  </time>
                </div>
                <p className="text-text/90 whitespace-pre-wrap break-words">
                  {e.message}
                </p>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}

/** Format a SQLite "YYYY-MM-DD HH:MM:SS" UTC string for display. */
function formatDate(s: string): string {
  // SQLite "datetime('now')" returns a UTC string without a Z; add it.
  const iso = s.includes("T") ? s : s.replace(" ", "T") + "Z";
  try {
    const d = new Date(iso);
    return d.toISOString().slice(0, 16).replace("T", " ");
  } catch {
    return s;
  }
}
