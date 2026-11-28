"use client";
import { Critter } from "@/components/world/critters";
import { PixelArt } from "@/components/world/pixel";
import { paintSky } from "@/components/world/pixel-sky";
import { Reveal } from "./reveal";

const examples = [
  {
    title: "a technical guide",
    body: "Explain a solution with code, examples, and context.",
    kind: "book" as const,
  },
  {
    title: "a project update",
    body: "Share what shipped, what changed, and what’s next.",
    kind: "pencil" as const,
  },
  {
    title: "a personal essay",
    body: "Give an idea room to become a story.",
    kind: "heart" as const,
  },
];
const skies = examples.map((_, i) =>
  paintSky({
    cols: 100,
    rows: 80,
    horizon: 60 + i * 3,
    hills: [60 + i * 3, 70, 78],
    clouds: [{ row: 10 + i * 2, col: [62, 18, 70][i], small: true }],
    seed: 41 + i * 13,
  }),
);

function Preview({ index }: { index: number }) {
  return (
    <div
      aria-hidden="true"
      className="group relative isolate aspect-square min-h-[380px] overflow-hidden rounded-[24px] bg-sky"
    >
      <PixelArt
        cols={100}
        rows={80}
        cells={skies[index]}
        fit="cover"
        soft
        className="-z-10 transition-transform duration-700 motion-safe:group-hover:scale-[1.025] motion-reduce:transition-none"
      />
      <div className="absolute bottom-0 left-5 right-0 top-[20%] overflow-hidden rounded-tl-2xl bg-[#fffefb] p-4 text-[#30343b] shadow-[0_4px_24px_rgba(0,40,100,.08)] transition-transform duration-300 motion-safe:group-hover:-translate-y-1 motion-reduce:transition-none lg:left-7 lg:p-5">
        {index === 0 ? (
          <>
            <p className="text-[10px] uppercase tracking-wider text-[#66758a]">Engineering notes</p>
            <p className="mt-3 text-base font-semibold leading-tight tracking-tight">
              A cache in twenty lines
            </p>
            <p className="mt-3 text-xs leading-relaxed">
              Start with a Map. Give each entry an expiry time.
            </p>
            <pre className="mt-4 rounded-lg bg-[#eef5fc] p-3 font-mono text-[10px] leading-4 text-[#1769d2]">
              {"const cache = new Map();\ncache.set(key, {\n  value, expiresAt\n});"}
            </pre>
            <div className="mt-4 grid grid-cols-2 border-b border-[#d8e6f6] pb-2 text-[10px]">
              <span>Operation</span>
              <span>Result</span>
            </div>
            <div className="mt-2 grid grid-cols-2 text-[10px]">
              <span>Expired entry</span>
              <span>Fetch again</span>
            </div>
          </>
        ) : index === 1 ? (
          <>
            <div className="relative mb-4 flex h-12 items-center justify-center rounded-lg bg-[#fff1c2]">
              <Critter
                kind="star"
                className="size-8 -rotate-6 transition-transform duration-500 motion-safe:group-hover:rotate-6 motion-reduce:transition-none"
              />
              <span className="ml-3 text-sm font-medium">Release notes</span>
            </div>
            <p className="text-base font-semibold leading-tight tracking-tight">
              A smaller, faster release
            </p>
            <p className="mt-3 text-xs leading-relaxed">This week, we focused on the details.</p>
            <div className="mt-4 space-y-2 text-xs">
              <p>
                <span className="mr-2 text-[#398150]">✓</span> Faster image loading
              </p>
              <p>
                <span className="mr-2 text-[#398150]">✓</span> A simpler navigation
              </p>
              <p>
                <span className="mr-2 text-[#66758a]">□</span> Keyboard shortcuts next
              </p>
            </div>
            <div className="mt-4 border-t border-[#d8e6f6] pt-3 text-[10px] text-[#66758a]">
              Small changes, released together.
            </div>
          </>
        ) : (
          <>
            <p className="text-[10px] text-[#66758a]">Personal notes · 4 min read</p>
            <p className="mt-4 font-serif text-[22px] leading-tight tracking-tight">
              The things we notice
              <br />
              when we slow down
            </p>
            <div className="mt-4 flex items-center gap-2 text-[10px] text-[#66758a]">
              <Critter kind="heart" className="size-5" />
              By Alex
            </div>
            <p className="mt-4 font-serif text-xs leading-5">
              I took the longer way home today. No headphones, no hurry. Just a street I thought I
              knew.
            </p>
            <p className="mt-3 font-serif text-xs leading-5">
              Halfway down the block, I stopped to look up.
            </p>
          </>
        )}
      </div>
    </div>
  );
}

export function PublishingExamples() {
  return (
    <section
      aria-labelledby="publishing-examples-title"
      className="landing-container landing-section"
    >
      <Reveal>
        <h2
          id="publishing-examples-title"
          className="font-display text-4xl font-medium leading-[1.03] tracking-[-0.045em] md:text-[56px]"
        >
          what will you publish?
        </h2>
        <div className="mt-8 grid gap-10 md:mt-12 md:grid-cols-3 md:gap-6">
          {examples.map((example, index) => (
            <div key={example.title} className="min-w-0">
              <Preview index={index} />
              <h3 className="mt-6 text-xl font-semibold tracking-tight">{example.title}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{example.body}</p>
            </div>
          ))}
        </div>
      </Reveal>
    </section>
  );
}
