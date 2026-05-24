"use client";

/* ─────────────────────────────────────────────────────────────────────────────
 * MusicPlayer — chunky-hardware-styled audio player.
 *
 * Layout:
 *   • Sticky control panel at the TOP of the list. Chunky pixel buttons
 *     (prev, play/pause, next), a scrub bar that you can click/drag, and
 *     a VT323 timecode (00:42 / 03:14).
 *   • Track list below. Click any row to play. Active row glows.
 *
 * Implementation notes (for the reader, not the user):
 *   • One hidden <audio> element, controlled via a ref. Cheaper than mounting
 *     one per track and only one can play at a time anyway.
 *   • Scrub bar uses an <input type="range"> for free keyboard a11y; we hide
 *     the default chrome and paint our own track + thumb in CSS.
 *   • Auto-advance: when a track ends, jumps to next (or stops at end of list).
 *   • Reduced-motion users get no extra animations.
 * ───────────────────────────────────────────────────────────────────────────── */

import { useEffect, useRef, useState } from "react";
import type { Track } from "@/lib/tracks";

type Props = { tracks: Track[] };

export function MusicPlayer({ tracks }: Props) {
  // -1 = nothing selected. Don't auto-play on mount (browsers block it anyway).
  const [index, setIndex] = useState<number>(-1);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const seekingRef = useRef(false);

  const track = index >= 0 ? tracks[index] : null;

  // ── audio event wiring ────────────────────────────────────────────────────
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;

    const onTime  = () => { if (!seekingRef.current) setCurrent(el.currentTime); };
    const onMeta  = () => setDuration(el.duration || 0);
    const onEnd   = () => { setPlaying(false); next(); };
    const onPlay  = () => setPlaying(true);
    const onPause = () => setPlaying(false);

    el.addEventListener("timeupdate",      onTime);
    el.addEventListener("loadedmetadata",  onMeta);
    el.addEventListener("ended",           onEnd);
    el.addEventListener("play",            onPlay);
    el.addEventListener("pause",           onPause);
    return () => {
      el.removeEventListener("timeupdate",     onTime);
      el.removeEventListener("loadedmetadata", onMeta);
      el.removeEventListener("ended",          onEnd);
      el.removeEventListener("play",           onPlay);
      el.removeEventListener("pause",          onPause);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  // ── controls ──────────────────────────────────────────────────────────────
  function pickTrack(i: number) {
    if (i < 0 || i >= tracks.length) return;
    if (i === index) {
      toggle();
      return;
    }
    setIndex(i);
    setCurrent(0);
    setDuration(0);
    // Defer until the new src is applied
    requestAnimationFrame(() => {
      const el = audioRef.current;
      if (el) {
        el.play().catch(() => {/* user-gesture not satisfied — silently ignore */});
      }
    });
  }

  function toggle() {
    const el = audioRef.current;
    if (!el || index < 0) return;
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  }

  function prev() { pickTrack(Math.max(0, index - 1)); }
  function next() { pickTrack(Math.min(tracks.length - 1, index + 1)); }

  function onScrub(e: React.ChangeEvent<HTMLInputElement>) {
    const t = Number(e.target.value);
    setCurrent(t);
  }
  function onScrubCommit(e: React.SyntheticEvent<HTMLInputElement>) {
    const el = audioRef.current;
    const t = Number((e.target as HTMLInputElement).value);
    if (el && Number.isFinite(t)) el.currentTime = t;
    seekingRef.current = false;
  }
  function onScrubStart() { seekingRef.current = true; }

  return (
    <div className="space-y-6">
      {/* ─── player panel ─────────────────────────────────────────────────── */}
      <div className="sticky top-2 z-20 border-2 border-purple/60 bg-surface/90 backdrop-blur shadow-glow">
        <div className="flex items-center gap-3 p-3">
          {/* chunky transport buttons */}
          <ChunkyButton onClick={prev}   disabled={index <= 0}                aria-label="previous">◀◀</ChunkyButton>
          <ChunkyButton onClick={toggle} disabled={index < 0}                 aria-label={playing ? "pause" : "play"} accent>
            {playing ? "❚❚" : "▶"}
          </ChunkyButton>
          <ChunkyButton onClick={next}   disabled={index >= tracks.length - 1} aria-label="next">▶▶</ChunkyButton>

          {/* scrub + timecode */}
          <div className="flex-1 min-w-0">
            <div className="flex items-baseline justify-between gap-3 font-pixel text-base">
              <span className="text-cyan tabular-nums">{fmt(current)}</span>
              <span className="truncate text-text/90 font-mono text-sm">
                {track ? track.title : <span className="text-text-muted italic">no track selected</span>}
              </span>
              <span className="text-cyan tabular-nums">{fmt(duration)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={Math.max(0, duration)}
              step={0.1}
              value={current}
              onChange={onScrub}
              onMouseDown={onScrubStart}
              onTouchStart={onScrubStart}
              onMouseUp={onScrubCommit}
              onTouchEnd={onScrubCommit}
              onKeyUp={onScrubCommit}
              disabled={duration === 0}
              aria-label="seek"
              className="tau-scrub w-full mt-1"
            />
          </div>
        </div>
      </div>

      {/* ─── track list ───────────────────────────────────────────────────── */}
      <ol className="space-y-3">
        {tracks.map((t, i) => {
          const active = i === index;
          return (
            <li key={t.file}>
              <button
                type="button"
                onClick={() => pickTrack(i)}
                className={[
                  "w-full text-left p-4 border transition-all",
                  active
                    ? "border-pink bg-surface-2/80 shadow-glow-pink"
                    : "border-purple/30 bg-surface/60 hover:border-pink/60 hover:bg-surface-2/40",
                ].join(" ")}
              >
                <div className="flex items-baseline gap-3">
                  <span className="font-pixel text-base text-text-muted tabular-nums w-10">
                    #{String(i + 1).padStart(2, "0")}
                  </span>
                  {active && playing && (
                    <span aria-hidden className="text-pink blink font-pixel">▮▮</span>
                  )}
                  <h2 className={[
                    "font-mono font-bold text-lg flex-1 truncate",
                    active ? "text-pink" : "text-text",
                  ].join(" ")}>
                    {t.title}
                  </h2>
                  <time
                    dateTime={t.date}
                    className="font-pixel text-base text-cyan tabular-nums"
                  >
                    {t.date}
                  </time>
                </div>
              </button>
            </li>
          );
        })}
      </ol>

      {/* hidden audio element — the player's actual engine.
          The .tau-scrub CSS for the scrub bar lives in globals.css. */}
      <audio
        ref={audioRef}
        src={track?.src}
        preload="metadata"
      />
    </div>
  );
}

/* ── chunky button ────────────────────────────────────────────────────────── */
function ChunkyButton({
  children, onClick, disabled, accent, ...rest
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  accent?: boolean;
  "aria-label"?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      {...rest}
      className={[
        "inline-flex items-center justify-center",
        "font-pixel text-2xl",
        "w-12 h-12 border-2",
        "transition-all select-none",
        accent
          ? "border-pink text-pink hover:bg-pink hover:text-void hover:shadow-glow-pink"
          : "border-purple text-purple hover:border-pink hover:text-pink hover:shadow-glow",
        "disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-current disabled:hover:shadow-none",
        "active:translate-y-px",
      ].join(" ")}
    >
      {children}
    </button>
  );
}

/* ── time formatter ──────────────────────────────────────────────────────── */
function fmt(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const s = Math.floor(seconds);
  const m = Math.floor(s / 60);
  const ss = String(s % 60).padStart(2, "0");
  return `${m}:${ss}`;
}
