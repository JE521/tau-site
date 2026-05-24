/* ─────────────────────────────────────────────────────────────────────────────
 * PageHeader — the title block used at the top of every non-home page.
 *
 *   <PageHeader
 *     path="~/projects"          // shown in pixel font above the title
 *     title="things i am making"  // the big gradient headline
 *     blurb="optional one-liner"  // small italic blurb under the title
 *   />
 *
 * Keeps page tops visually consistent. Replace any of these props with
 * children as the pages grow more bespoke.
 * ───────────────────────────────────────────────────────────────────────────── */

export function PageHeader({
  path,
  title,
  blurb,
}: {
  path: string;
  title: string;
  blurb?: string;
}) {
  return (
    <header className="mb-10">
      <p className="font-pixel text-xl text-text-muted">
        $ cd {path}
      </p>
      <h1 className="mt-2 font-mono font-bold text-4xl md:text-5xl leading-tight">
        <span className="text-grad glow-text">{title}</span>
      </h1>
      {blurb && (
        <p className="mt-3 text-text/80 italic max-w-2xl">{blurb}</p>
      )}
      <hr className="divider mt-6" />
    </header>
  );
}
