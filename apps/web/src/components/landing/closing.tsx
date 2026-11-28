"use client";
import { useEffect, useRef, useId } from "react";
import { GithubLogo } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";

import { GITHUB_URL } from "@/lib/site";
import { SkyScene } from "@/components/world/sky";
import { Critter, critterKinds, type CritterKind } from "@/components/world/critters";
import { Reveal } from "./reveal";

// One placement per character, in a dedicated scene below the CTA.
const flock = [
  "left-[6%] top-[12%]",
  "left-[25%] top-[5%]",
  "left-[45%] top-[18%]",
  "left-[65%] top-[8%]",
  "left-[85%] top-[16%]",
  "left-[14%] top-[58%]",
  "left-[33%] top-[68%]",
  "left-[52%] top-[52%]",
  "left-[71%] top-[65%]",
  "left-[89%] top-[55%]",
];

// Bottom of each drawing, including its outline, in the 48-unit SVG canvas.
const baselines: Record<CritterKind, number> = {
  page: 43.25,
  plane: 43.25, // This slot uses the footer ink bottle.
  letter: 39.25,
  book: 40.25,
  heart: 42.25,
  star: 41.55,
  bookmark: 44.25,
  pencil: 46.25,
  cup: 43.25,
  cloud: 39.25,
};

function InkBottle({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={className}>
      <g stroke="#16140f" strokeWidth="2.5" strokeLinejoin="round">
        <path d="M17 15h14v7l7 6v10a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V28l7-6Z" fill="#a6dcff" />
        <path d="M16 7h16v9H16Z" fill="#a78bfa" />
        <path d="M11 29h26" fill="none" />
      </g>
      <ellipse cx="19" cy="34" rx="2" ry="2.6" fill="#16140f" />
      <ellipse cx="29" cy="34" rx="2" ry="2.6" fill="#16140f" />
      <circle cx="15.5" cy="38" r="1.6" fill="#ff7aa2" opacity=".55" />
      <circle cx="32.5" cy="38" r="1.6" fill="#ff7aa2" opacity=".55" />
    </svg>
  );
}

export function Closing() {
  const arrowId = useId();
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = root.current;
    if (
      !host ||
      !matchMedia("(hover: hover) and (pointer: fine)").matches ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const link = host.querySelector("a")!;
    const path = host.querySelector<SVGPathElement>("[data-thread]")!;
    const art = [...host.querySelectorAll<HTMLElement>("[data-shy]")];
    let frame = 0;
    let target = { x: 0, y: 0 },
      point = { x: 0, y: 0 };
    let active = false;
    const reset = () => {
      active = false;
      cancelAnimationFrame(frame);
      frame = 0;
      path.style.opacity = "0";
      art.forEach((el) => {
        (el.querySelector("[data-diver]") as HTMLElement).style.transform = "translateY(0)";
        (el.querySelector("[data-line]") as HTMLElement).style.opacity = "1";
      });
    };
    const draw = () => {
      frame = 0;
      if (!active) return;
      point.x += (target.x - point.x) * 0.2;
      point.y += (target.y - point.y) * 0.2;
      const box = host.getBoundingClientRect(),
        button = link.getBoundingClientRect();
      const cx = button.left + button.width / 2 - box.left;
      const cy = button.top + button.height / 2 - box.top;
      const side = Math.abs(point.x - cx) > Math.abs(point.y - cy) + button.width / 2;
      const end = {
        x: side ? (point.x < cx ? button.left - box.left - 12 : button.right - box.left + 12) : cx,
        y: side ? cy : point.y < cy ? button.top - box.top - 10 : button.bottom - box.top + 10,
      };
      const reach = Math.min(180, Math.hypot(end.x - point.x, end.y - point.y) * 0.4);
      const bx = side ? end.x + (point.x < cx ? -reach : reach) : end.x;
      const by = side ? end.y : end.y + (point.y < cy ? -reach : reach);
      path.setAttribute(
        "d",
        `M ${point.x} ${point.y} C ${point.x + (end.x - point.x) * 0.4} ${point.y + 60} ${bx} ${by} ${end.x} ${end.y}`,
      );
      const over =
        target.x > button.left - box.left - 8 &&
        target.x < button.right - box.left + 8 &&
        target.y > button.top - box.top - 8 &&
        target.y < button.bottom - box.top + 8;
      path.style.opacity = over ? "0" : "0.85";
      const length = path.getTotalLength();
      art.forEach((el) => {
        const r = el.getBoundingClientRect();
        let hit =
          target.x + box.left >= r.left &&
          target.x + box.left <= r.right &&
          target.y + box.top >= r.top &&
          target.y + box.top <= r.bottom;
        for (let n = 0; n <= 64 && !over; n++) {
          const p = path.getPointAtLength((length * n) / 64);
          if (
            p.x + box.left > r.left - 12 &&
            p.x + box.left < r.right + 12 &&
            p.y + box.top > r.top - 12 &&
            p.y + box.top < r.bottom + 12
          ) {
            hit = true;
            break;
          }
        }
        (el.querySelector("[data-line]") as HTMLElement).style.opacity = hit ? "0" : "1";
        (el.querySelector("[data-diver]") as HTMLElement).style.transform = hit
          ? "translateY(100%)"
          : "translateY(0)";
      });
      frame = requestAnimationFrame(draw);
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const box = host.getBoundingClientRect();
      target = { x: event.clientX - box.left, y: event.clientY - box.top };
      if (!active) point = { ...target };
      active = true;
      if (!frame) frame = requestAnimationFrame(draw);
    };
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerleave", reset);
    window.addEventListener("blur", reset);
    window.addEventListener("scroll", reset, true);
    return () => {
      reset();
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", reset);
      window.removeEventListener("blur", reset);
      window.removeEventListener("scroll", reset, true);
    };
  }, []);
  return (
    <div ref={root} className="relative">
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible"
      >
        <defs>
          <marker id={arrowId} markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M1 1 L6 4 L1 7" fill="none" stroke="white" strokeWidth="1.5" />
          </marker>
        </defs>
        <path
          markerEnd={`url(#${arrowId})`}
          data-thread
          fill="none"
          stroke="white"
          strokeWidth="2"
          strokeDasharray="6 7"
          strokeLinecap="round"
          style={{ opacity: 0, transition: "opacity 180ms" }}
        />
      </svg>
      <SkyScene variant="hero" fringe="both" className="pt-32 pb-16 md:pt-40 md:pb-18">
        <Reveal className="relative mx-auto max-w-3xl px-4 text-center">
          <h2 className="font-display text-[clamp(44px,8vw,104px)] font-medium leading-[0.9] tracking-[-0.055em] [text-shadow:0_4px_0_rgba(0,50,120,.18)]">
            your notes are already a post.
          </h2>
          <p className="mt-4 text-2xl text-[#fff8e6] md:text-3xl">
            they just don&apos;t know it yet.
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Button size="lg" variant="secondary" asChild>
              <a href={GITHUB_URL}>
                <GithubLogo weight="fill" />
                star on github
              </a>
            </Button>
          </div>
        </Reveal>
        <div className="relative mx-auto mt-6 h-36 w-full max-w-7xl sm:h-40">
          {critterKinds.map((kind, i) => (
            <div
              key={kind}
              data-shy
              aria-hidden="true"
              className={`absolute overflow-hidden px-2 ${flock[i]}`}
            >
              <div
                data-diver
                className="transition-transform duration-300 motion-reduce:transition-none"
                style={{ marginBottom: 3 - ((48 - baselines[kind]) / 48) * (i % 2 ? 28 : 36) }}
              >
                {kind === "plane" ? (
                  <InkBottle className="size-7" />
                ) : (
                  <Critter kind={kind} className={i % 2 ? "size-7" : "size-9"} />
                )}
              </div>
              <span
                data-line
                className="absolute inset-x-0 bottom-0 h-[3px] bg-white transition-opacity duration-300 motion-reduce:transition-none"
              />
            </div>
          ))}
        </div>
      </SkyScene>
    </div>
  );
}
