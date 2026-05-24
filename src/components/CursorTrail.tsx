"use client";

/* ─────────────────────────────────────────────────────────────────────────────
 * CursorTrail — subtle particle trail that follows the mouse.
 *
 * How it works (skim me):
 *   1. Listen to mousemove. For each event, append a small absolutely-positioned
 *      <div> to a fixed container at the cursor position.
 *   2. Each particle has a CSS animation that fades + shrinks over ~600ms, then
 *      removes itself on `animationend`.
 *   3. We throttle: max one particle per ~22ms (≈45fps). Cheaper than 144hz
 *      mouse polling and the eye can't tell.
 *   4. State is opt-out — the Footer toggles a localStorage key + dispatches
 *      `tau:cursor-toggle`. We listen and stop adding particles when OFF.
 *   5. Reduced-motion users get no trail.
 *
 * The trail is purely decorative. Pointer-events are disabled so it can't
 * intercept clicks.
 * ───────────────────────────────────────────────────────────────────────────── */

import { useEffect, useRef } from "react";

const STORAGE_KEY = "tau:cursor-trail";
const THROTTLE_MS = 22;
const PARTICLE_MS = 600;

export function CursorTrail() {
  const enabledRef = useRef(true);
  const lastRef = useRef(0);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    // respect prefers-reduced-motion — no trail at all
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      enabledRef.current = false;
    }

    // load persisted preference
    try {
      const v = localStorage.getItem(STORAGE_KEY);
      if (v === "0") enabledRef.current = false;
    } catch {}

    const container = document.createElement("div");
    container.style.position = "fixed";
    container.style.inset = "0";
    container.style.pointerEvents = "none";
    container.style.zIndex = "9999";
    document.body.appendChild(container);
    containerRef.current = container;

    function onMove(e: MouseEvent) {
      if (!enabledRef.current) return;
      const now = performance.now();
      if (now - lastRef.current < THROTTLE_MS) return;
      lastRef.current = now;

      const dot = document.createElement("span");
      dot.style.cssText = `
        position: absolute;
        left: ${e.clientX - 4}px;
        top: ${e.clientY - 4}px;
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: radial-gradient(circle, rgba(255,46,151,0.95), rgba(128,33,222,0.65) 50%, transparent 80%);
        box-shadow: 0 0 10px rgba(128,33,222,0.7);
        opacity: 0.9;
        will-change: transform, opacity;
        animation: tau-trail ${PARTICLE_MS}ms ease-out forwards;
      `;
      container.appendChild(dot);
      dot.addEventListener("animationend", () => dot.remove(), { once: true });
    }

    function onToggle(e: Event) {
      const next = (e as CustomEvent<boolean>).detail;
      enabledRef.current = !!next;
      if (!next) container.replaceChildren();
    }

    // Inject the keyframes once — easier than dragging a CSS class through Tailwind
    if (!document.getElementById("tau-trail-keyframes")) {
      const style = document.createElement("style");
      style.id = "tau-trail-keyframes";
      style.textContent = `
        @keyframes tau-trail {
          0%   { transform: scale(1)   translate(0,0); opacity: 0.9; }
          100% { transform: scale(0.2) translate(0,4px); opacity: 0; }
        }
      `;
      document.head.appendChild(style);
    }

    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("tau:cursor-toggle", onToggle as EventListener);

    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("tau:cursor-toggle", onToggle as EventListener);
      container.remove();
    };
  }, []);

  // Component renders nothing — all DOM is created imperatively above.
  return null;
}
