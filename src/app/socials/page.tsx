/* /socials — grid of social-network buttons. Data lives in socials.json. */

import { PageHeader } from "@/components/PageHeader";
import { SocialIcon } from "@/components/SocialIcon";
import { SOCIALS } from "@/data/socials";

export const metadata = { title: "/socials — τ" };

export default function Socials() {
  return (
    <>
      <PageHeader
        path="~/socials"
        title="elsewhere on the wire."
        blurb="i don't use most of these every day. that's by design."
      />

      <ul className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        {SOCIALS.map((s) => {
          const isNoLink = s.url === "#";
          const tileClass = `
            group relative block aspect-square p-4
            border border-purple/30 bg-surface/60
            transition-all
            flex flex-col items-center justify-center gap-3
            ${isNoLink
              ? "cursor-default"
              : "hover:border-pink hover:bg-surface-2/80 hover:shadow-glow-pink"}
          `;
          const inner = (
            <>
              <SocialIcon
                name={s.icon}
                className={`w-12 h-12 transition-colors ${isNoLink ? "text-purple/60" : "text-purple group-hover:text-pink"}`}
              />
              <div className="text-center">
                <div className={`font-mono font-bold transition-colors ${isNoLink ? "text-text/70" : "text-text group-hover:text-pink"}`}>
                  {s.label}
                </div>
                <div className="font-pixel text-base text-text-muted group-hover:text-text/80 transition-colors mt-0.5 break-all">
                  {s.handle}
                </div>
              </div>
              {!isNoLink && (
                <span
                  aria-hidden
                  className="absolute top-2 right-2 font-pixel text-base text-text-muted group-hover:text-pink transition-colors"
                >
                  →
                </span>
              )}
            </>
          );
          return (
            <li key={s.label}>
              {isNoLink ? (
                <div className={tileClass}>{inner}</div>
              ) : (
                <a href={s.url} target="_blank" rel="noopener noreferrer" className={tileClass}>
                  {inner}
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
