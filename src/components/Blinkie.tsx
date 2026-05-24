/* ─────────────────────────────────────────────────────────────────────────────
 * Blinkie — small inline ornaments in the spirit of mid-2000s GIF "blinkies."
 *
 * Real blinkies are 150×20 GIFs. Drop those into /public/blinkies/ and use:
 *
 *     <img src="/blinkies/anti-corporate.gif" alt="anti corporate" width={150} height={20} />
 *
 * This component is for the times you want a CSS one — sharper text, scales
 * with the user's font size, and you can theme it without exporting to
 * EZGif. Use the same dimensions (~150×20) so the visual cadence matches
 * any real GIFs you mix in.
 *
 * Variants:
 *   purple — purple bg, pink text
 *   pink   — pink bg, purple text
 *   cyan   — cyan bg, void text  (use sparingly)
 * ───────────────────────────────────────────────────────────────────────────── */

type Variant = "purple" | "pink" | "cyan";

const VARIANTS: Record<Variant, string> = {
  purple: "bg-purple text-pink border-pink/60",
  pink:   "bg-pink text-purple border-purple/80",
  cyan:   "bg-cyan text-void border-purple",
};

export function Blinkie({
  children,
  variant = "purple",
  blink = true,
}: {
  children: React.ReactNode;
  variant?: Variant;
  /** Set to false if you want it to stay solid (e.g. inside a sentence). */
  blink?: boolean;
}) {
  return (
    <span
      className={[
        "inline-flex items-center justify-center",
        "h-5 px-2 mx-1",
        "font-pixel text-base leading-none uppercase tracking-wide",
        "border-2",
        "shadow-glow-pink",
        "select-none",
        VARIANTS[variant],
        blink ? "blink" : "",
      ].join(" ")}
      style={{ minWidth: 150 }}
    >
      {children}
    </span>
  );
}
