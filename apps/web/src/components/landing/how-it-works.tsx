"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import {
  ClipboardText,
  Eye,
  FileMd,
  ImageSquare,
  Layout,
  MagnifyingGlass,
  RssSimple,
  UserPlus,
  type Icon,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { Critter, type CritterKind } from "@/components/world/critters";
import { PixelArt, paintPixels } from "@/components/world/pixel";

// The landscape is pixel art on a fixed grid. Rows run top to bottom.
const COLS = 240;
const ROWS = 60;
const GROUND = 53;
const tops = [42, 31, 20, 9];
const bandColors = ["#3ccf45", "#b6ea3c", "#6ee23a", "#3ccf45"];
const bandShades = ["#34bf3e", "#a6dc30", "#62d433", "#34bf3e"];
const SKY = "#a6dcfb";
const SKY_SPECK = "#c2e8fd";
const CREAM = "#fbf3d5";
const edge = (row: number) => 6 + Math.floor((GROUND - row) / 2) * 7;

// Each band's left end is a cream staircase that meets the cream ledge on its top, like terraced steps.
const scene = paintPixels(COLS, GROUND + 7, (row, col, random) => {
  const roll = random();
  if (row >= GROUND) {
    if (roll >= 1 - (row - GROUND + 1) / 8) return "";
    return random() < 0.25 ? "#86e04a" : bandColors[0];
  }
  if (row < 8 && roll > ((row + 1) / 9) ** 1.4) return "";
  if (col < edge(row)) return random() < 0.05 ? SKY_SPECK : SKY;
  const band = tops.findIndex((top) => top <= row);
  if (band >= 0 && (row - tops[band] < 2 || col < edge(row) + 2)) return CREAM;
  const shade = band < 0 ? 3 : band;
  return random() < 0.07 ? bandShades[shade] : bandColors[shade];
});

// The cast at work on real jot jobs, one stretch of the trip per terrace.
// The editor demo covers the panels, so these stick to what it doesn't show.
const terraces: { kind: CritterKind; jobs: { icon: Icon; text: string }[] }[] = [
  {
    kind: "page",
    jobs: [
      { icon: ClipboardText, text: "keeping headings from a Google Doc" },
      { icon: FileMd, text: "importing README.md" },
    ],
  },
  {
    kind: "book",
    jobs: [
      { icon: ImageSquare, text: "dropping in a screenshot" },
      { icon: Layout, text: "putting the cover first" },
    ],
  },
  {
    kind: "plane",
    jobs: [
      { icon: RssSimple, text: "landing in the RSS feed" },
      { icon: MagnifyingGlass, text: "showing up in discover" },
    ],
  },
  {
    kind: "letter",
    jobs: [
      { icon: UserPlus, text: "confirming a subscriber" },
      { icon: Eye, text: "counting reads" },
    ],
  },
];

function Job({ jobs, offset }: { jobs: { icon: Icon; text: string }[]; offset: number }) {
  const still = !!useReducedMotionConfig();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (still) return;
    let timer: ReturnType<typeof setInterval>;
    const start = setTimeout(
      () => {
        setI((n) => (n + 1) % jobs.length);
        timer = setInterval(() => setI((n) => (n + 1) % jobs.length), 3600);
      },
      3600 + offset * 800,
    );
    return () => {
      clearTimeout(start);
      clearInterval(timer);
    };
  }, [still, jobs.length, offset]);
  const { icon: JobIcon, text } = jobs[i];
  return (
    <span className="relative flex h-7 items-center overflow-hidden whitespace-nowrap rounded-full bg-white px-2.5 text-[11px] text-ink shadow-[0_1px_0_rgba(0,0,0,.06),0_2px_8px_-2px_rgba(0,0,0,.12)] md:text-xs">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={text}
          initial={{ y: 14, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -14, opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="flex items-center gap-1.5"
        >
          <JobIcon weight="bold" className="size-3.5 text-sky" />
          {text}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function Landscape() {
  return (
    <div aria-hidden="true" className="flex justify-center overflow-hidden">
      <div className="relative aspect-[240/60] w-full min-w-[880px] shrink-0">
        <PixelArt cols={COLS} rows={ROWS} cells={scene} />
        {terraces.map((terrace, i) => (
          <div
            key={terrace.kind}
            className="absolute flex -translate-y-full items-end gap-2"
            style={{
              left: `${((edge(tops[i]) + 3) / COLS) * 100}%`,
              top: `${(tops[i] / ROWS) * 100}%`,
            }}
          >
            <Critter
              kind={terrace.kind}
              blinkDelay={-i}
              className="size-9 animate-[hop_2.4s_ease-in-out_infinite] motion-reduce:animate-none md:size-10"
              style={{ animationDelay: `${-i * 0.6}s` }}
            />
            <span className="mb-1.5">
              <Job jobs={terrace.jobs} offset={i} />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// Corners step in by one pixel, like the landscape above.
const notched =
  "[clip-path:polygon(0_6px,3px_6px,3px_3px,6px_3px,6px_0,calc(100%_-_6px)_0,calc(100%_-_6px)_3px,calc(100%_-_3px)_3px,calc(100%_-_3px)_6px,100%_6px,100%_calc(100%_-_6px),calc(100%_-_3px)_calc(100%_-_6px),calc(100%_-_3px)_calc(100%_-_3px),calc(100%_-_6px)_calc(100%_-_3px),calc(100%_-_6px)_100%,6px_100%,6px_calc(100%_-_3px),3px_calc(100%_-_3px),3px_calc(100%_-_6px),0_calc(100%_-_6px))]";

const stops: { title: string; body: string; stripe: string }[] = [
  {
    title: "paste it in",
    body: "paste formatted text or import Markdown. edit headings, lists, links, and images in the same document.",
    stripe: "bg-[#bfe6ff]",
  },
  {
    title: "give it a look",
    body: "choose a font, accent, theme, and reading width. arrange the header, cover, content, and author details.",
    stripe: "bg-[#ffe98a]",
  },
  {
    title: "publish it",
    body: "share it openly or keep it unlisted. keep editing; readers see the live page until you publish again.",
    stripe: "bg-[#ffc2d6]",
  },
];

export function HowItWorks() {
  return (
    <section id="how" className="landing-section scroll-mt-20">
      <Landscape />
      <div className="landing-container pt-12 md:pt-16">
        <h2 className="max-w-3xl font-display text-4xl font-medium leading-[1.03] tracking-[-0.045em] md:text-[56px]">
          from draft to published.
        </h2>
        <ol className="mt-8 grid gap-6 md:mt-12 md:grid-cols-3">
          {stops.map((stop, i) => (
            <motion.li
              key={stop.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.5, delay: i * 0.07 }}
              className={cn(
                "relative flex flex-col bg-foreground/[0.045] p-6 pb-8 md:p-8",
                notched,
              )}
            >
              <span className="font-display text-4xl font-normal tracking-[-0.04em]">{i + 1}</span>
              <h3 className="mt-3 text-lg font-semibold tracking-[-0.02em]">{stop.title}</h3>
              <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted-foreground">
                {stop.body}
              </p>
              <span className={cn("absolute inset-x-1.5 bottom-1.5 h-1.5", stop.stripe)} />
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}
