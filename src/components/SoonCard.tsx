/* ─────────────────────────────────────────────────────────────────────────────
 * SoonCard — the "this page exists but isn't filled in yet" placeholder.
 *
 * Used on stub pages so navigation works and tau can iterate on visual design
 * before pouring content in. Replace the <SoonCard /> with real content as
 * each page gets fleshed out.
 *
 *   <SoonCard editPath="src/app/projects/page.tsx">
 *     loose prose about what's going to live here
 *   </SoonCard>
 * ───────────────────────────────────────────────────────────────────────────── */

export function SoonCard({
  editPath,
  children,
}: {
  editPath: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="border border-purple/30 bg-surface/70 backdrop-blur-sm shadow-glow">
      {/* terminal-style title bar — matches the home-page panes */}
      <div className="flex items-center justify-between px-4 py-1.5 border-b border-purple/30 bg-surface-2/80">
        <div className="flex items-center gap-1.5">
          <span aria-hidden className="w-2.5 h-2.5 rounded-full bg-pink/80"   />
          <span aria-hidden className="w-2.5 h-2.5 rounded-full bg-purple/80" />
          <span aria-hidden className="w-2.5 h-2.5 rounded-full bg-cyan/80"   />
        </div>
        <span className="font-pixel text-base text-text-muted">~/wip.txt</span>
        <span className="font-pixel text-base text-text-muted">— □ ✕</span>
      </div>

      <div className="px-6 py-6 space-y-4">
        <p className="font-pixel text-2xl text-pink">
          <span className="blink">▮</span> page under construction
        </p>

        <div className="text-text/85 leading-relaxed space-y-3">
          {children}
        </div>

        <p className="font-mono text-xs text-text-muted pt-2 border-t border-purple/20">
          edit me → <span className="text-purple">{editPath}</span>
        </p>
      </div>
    </div>
  );
}
