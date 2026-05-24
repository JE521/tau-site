/* ─────────────────────────────────────────────────────────────────────────────
 * / — Home.  "Screaming into the void" blog feed + auto site updates.
 *
 * Sections, top to bottom:
 *   HERO          : welcome + tagline + quick links
 *   UPDATES.LOG   : auto-derived from src/lib/feed.ts — pulls recent activity
 *                   across posts, projects, etc. Add a post → it shows up here.
 *   FEED          : 5 most recent "screaming into the void" posts.
 *                   Older posts live on /void with pagination.
 *   INTERESTS     : identity strip + blinkies.
 * ───────────────────────────────────────────────────────────────────────────── */

import Link from "next/link";
import { POSTS } from "@/data/posts";
import { getRecentEvents } from "@/lib/feed";
import { Blinkie } from "@/components/Blinkie";

const HOME_POST_LIMIT = 5;

export default function Home() {
  const recentPosts = POSTS.slice(0, HOME_POST_LIMIT);
  const totalPosts  = POSTS.length;
  const updates     = getRecentEvents(5);

  return (
    <div className="space-y-14">
      {/* ─── hero ─────────────────────────────────────────────────────────── */}
      <section className="relative">
        <p className="font-pixel text-xl text-text-muted">$ cat ~/.profile</p>

        <h1 className="mt-2 font-mono font-bold text-5xl md:text-6xl leading-tight">
          <span className="text-grad glow-text">welcome to the void.</span>
        </h1>

        <p className="mt-5 text-lg max-w-xl text-text/90">
          tau&rsquo;s corner of the internet. hardware projects, self hosting,
          yap, and interests. check out what i&rsquo;m doing{" "}
          <Link href="/now" className="text-pink hover:underline underline-offset-4">/now</Link>
          , and leave a message in the{" "}
          <Link href="/guestbook" className="text-pink hover:underline underline-offset-4">guestbook</Link>.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3 text-sm font-mono">
          <Link
            href="/now"
            className="
              inline-flex items-center gap-2 px-3 py-1.5
              border border-purple/50 hover:border-pink
              text-text hover:text-pink
              transition-colors
            "
          >
            <span className="inline-block w-2 h-2 rounded-full bg-cyan blink" />
            currently → /now
          </Link>
          <Link
            href="/guestbook"
            className="
              inline-flex items-center gap-2 px-3 py-1.5
              border border-purple/50 hover:border-pink
              text-text hover:text-pink
              transition-colors
            "
          >
            ✎ sign the guestbook
          </Link>
        </div>
      </section>

      {/* ─── updates.log (auto) ───────────────────────────────────────────── */}
      <section
        aria-labelledby="updates-h"
        className="relative border border-purple/30 bg-surface/70 backdrop-blur-sm shadow-glow"
      >
        <div className="flex items-center justify-between px-4 py-1.5 border-b border-purple/30 bg-surface-2/80">
          <div className="flex items-center gap-1.5">
            <span aria-hidden className="w-2.5 h-2.5 rounded-full bg-pink/80"   />
            <span aria-hidden className="w-2.5 h-2.5 rounded-full bg-purple/80" />
            <span aria-hidden className="w-2.5 h-2.5 rounded-full bg-cyan/80"   />
          </div>
          <h2 id="updates-h" className="font-pixel text-base text-text-muted">
            ~/updates.log
          </h2>
          <span className="font-pixel text-base text-text-muted">— □ ✕</span>
        </div>

        <ul className="px-5 py-4 space-y-2 font-mono text-sm">
          {updates.map((u, i) => (
            <li key={`${u.iso}-${i}`} className="flex flex-wrap items-baseline gap-x-3">
              <span className="font-pixel text-base text-cyan tabular-nums">
                [{u.date}]
              </span>
              <Link
                href={u.href}
                className="text-text hover:text-pink hover:underline underline-offset-4 transition-colors"
              >
                {u.summary}
              </Link>
            </li>
          ))}
          {updates.length === 0 && (
            <li className="text-text-muted italic">no activity yet. add a post or project.</li>
          )}
        </ul>
      </section>

      {/* ─── post feed (5 most recent) ────────────────────────────────────── */}
      <section aria-labelledby="feed-h">
        <header className="flex flex-wrap items-baseline gap-x-4 gap-y-1 mb-6">
          <h2 id="feed-h" className="font-mono font-bold text-3xl glow-text">
            <span className="text-grad">screaming into the void</span>
          </h2>
          <span aria-hidden className="text-text-muted font-pixel text-xl">
            // showing {recentPosts.length} of {totalPosts}
          </span>
        </header>

        <hr className="divider mb-8" />

        <ol className="space-y-10">
          {recentPosts.map((p, i) => (
            <li key={p.id}>
              <Post post={p} index={i} />
            </li>
          ))}
        </ol>

        <p className="mt-8 text-right">
          <Link
            href="/void"
            className="font-mono text-sm text-purple hover:text-pink"
          >
            {totalPosts > HOME_POST_LIMIT
              ? "view all posts in /void →"
              : "go to /void archive →"}
          </Link>
        </p>
      </section>

      {/* ─── interests strip ──────────────────────────────────────────────── */}
      <section className="relative border border-purple/30 bg-void/60 px-6 py-8 text-center shadow-glow">
        <p className="font-pixel text-2xl text-text-muted leading-relaxed">
          <span className="text-grad">hardware hacker</span>
          {" · "}
          <span className="text-pink">embedded dev</span>
          {" · "}
          <span className="text-cyan">manga goblin</span>
          {" · "}
          <span className="text-grad">indie-web believer</span>
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <Blinkie variant="purple">no algorithm</Blinkie>
          <Blinkie variant="pink" blink={false}>self-hosted</Blinkie>
          <Blinkie variant="purple" blink={false}>built by hand</Blinkie>
        </div>
      </section>
    </div>
  );
}

/* ── post card ─────────────────────────────────────────────────────────────
 * A single feed entry styled as a thread-line — the glowing pink bullet on
 * the left makes the column read like an IRC log.
 */
function Post({ post, index }: { post: import("@/data/posts").Post; index: number }) {
  const offset = index % 2 === 0 ? "" : "md:translate-x-3";
  return (
    <article className={`relative border-l-2 border-purple/60 pl-6 transition-transform ${offset}`}>
      <span
        aria-hidden
        className="absolute -left-[7px] top-2 w-3 h-3 rounded-full bg-pink shadow-glow-pink"
      />

      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 mb-1">
        <time dateTime={post.iso} className="font-pixel text-lg text-cyan tabular-nums">
          {post.date}
        </time>
        {post.mood && (
          <span className="font-pixel text-base text-text-muted">
            // mood: <span className="text-pink">{post.mood}</span>
          </span>
        )}
      </div>

      <h3 className="font-mono font-bold text-2xl mb-3">
        <a
          href={`#${post.id}`}
          id={post.id}
          className="text-text hover:text-grad hover:glow-text transition-colors"
        >
          {post.title}
        </a>
      </h3>

      <div className="space-y-3 text-text/90 leading-relaxed">
        {post.body.split("\n\n").map((para, k) => <p key={k}>{para}</p>)}
      </div>

      <ul className="mt-4 flex flex-wrap gap-2 font-mono text-xs">
        {post.tags.map((t) => (
          <li
            key={t}
            className="px-2 py-0.5 border border-purple/40 text-text-muted hover:text-pink hover:border-pink/70 transition-colors"
          >
            #{t}
          </li>
        ))}
      </ul>
    </article>
  );
}
