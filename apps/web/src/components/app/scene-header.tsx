import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Critter, type CritterKind } from "@/components/world/critters";
import { PixelArt } from "@/components/world/pixel";
import { paintSky } from "@/components/world/pixel-sky";
import { pageContainer } from "./page-body";

// A short, wide slice of the landing sky: two clouds, a corner sun, hills that crumble into the page.
const band = {
  cols: 240,
  rows: 48,
  cells: paintSky({
    cols: 240,
    rows: 48,
    horizon: 38,
    hills: [34, 39, 43],
    clouds: [
      { row: 7, col: 18, small: true },
      { row: 3, col: 132, small: true },
    ],
    sun: { row: 1, col: 228, radius: 11 },
    fringeBottom: 4,
    seed: 21,
  }),
};

/**
 * The painted pixel sky band at the top of an app page, with white title text.
 * Decorations occupy their own row above actions to keep controls unobstructed.
 * `<SceneHeader title="discover." cast={["plane", "cloud", "letter"]} actions={<Button />} />`
 */
export function SceneHeader({
  title,
  subtitle,
  critter,
  cast,
  actions,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  /** A single cast member who hops on the hills, right of the title. */
  critter?: CritterKind;
  /** Up to four critters: the first on the hills, the others floating in the sky. */
  cast?: CritterKind[];
  /** Buttons on the right; ink and outline buttons read well on the sky. */
  actions?: ReactNode;
  className?: string;
}) {
  const crew = (cast ?? (critter ? [critter] : [])).slice(0, 4);
  return (
    <header className={cn("relative isolate overflow-hidden text-white", className)}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <PixelArt {...band} fit="cover" soft />
      </div>
      <div
        className={cn(
          pageContainer,
          "flex flex-wrap items-end justify-between gap-5 pb-24 pt-9 md:pb-28 md:pt-12",
        )}
      >
        <div className="min-w-0">
          <h1 className="font-display text-4xl font-medium leading-[1.02] tracking-[-0.05em] [text-shadow:0_3px_0_rgba(0,50,120,.18)] md:text-5xl">
            {title}
          </h1>
          {subtitle && <p className="on-sky mt-2.5 max-w-xl font-medium text-white">{subtitle}</p>}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-6">
          <div aria-hidden="true" className="pointer-events-none flex h-12 items-center gap-5">
            {crew.map((kind, i) => (
              <Critter
                key={`${kind}-${i}`}
                kind={kind}
                className="size-8 animate-[hop_3s_ease-in-out_infinite] motion-reduce:animate-none"
              />
            ))}
          </div>
          {actions && <div className="flex flex-wrap gap-2.5">{actions}</div>}
        </div>
      </div>
    </header>
  );
}
