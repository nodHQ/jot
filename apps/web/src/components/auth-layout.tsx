"use client";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import { Brand } from "./brand/logo";
import { PixelArt } from "./world/pixel";
import { paintSky } from "./world/pixel-sky";
import { AuthArtwork } from "./auth-artwork";

const stories = {
  login: {
    title: "pick up where\nyou left off.",
    body: "Pick up a draft, follow an idea, and make it yours.",
  },
  signup: {
    title: "a small thought.\na whole new world.",
    body: "Start with a thought. Give it a place to live.",
  },
  recovery: {
    title: "a little detour.\nthen back to you.",
    body: "Get back to your account and the pages you've made.",
  },
};
type Variant = keyof typeof stories;

const scenes = Object.fromEntries(
  (["login", "signup", "recovery"] as const).map((kind, i) => [
    kind,
    paintSky({
      cols: 120,
      rows: 160,
      horizon: 140,
      hills: [140, 149, 157],
      clouds: [
        { row: 65 + i * 5, col: 3, small: true },
        { row: 103 - i * 4, col: 99, small: true },
      ],
      sun: { row: 5, col: 112, radius: 10 },
      seed: 31 + i * 13,
    }),
  ]),
) as Record<Variant, [string, string][]>;

export function AuthLayout({
  eyebrow,
  title,
  sub,
  children,
  variant = "recovery",
}: {
  eyebrow: string;
  title: ReactNode;
  sub: ReactNode;
  children: ReactNode;
  variant?: Variant;
}) {
  const story = stories[variant];
  return (
    <main
      className={cn(
        "grid min-h-svh bg-white lg:grid-cols-2",
        variant === "signup" && "auth-signup",
      )}
    >
      <section className="flex min-w-0 flex-col px-6 py-7 sm:px-12 lg:px-10">
        <Brand />
        <div className="mx-auto my-auto w-full max-w-sm py-10 lg:py-12">
          <p className="mb-3 text-sm font-medium text-[#1769d2]">{eyebrow}</p>
          <h1 className="font-display text-3xl font-medium leading-tight tracking-[-0.035em] sm:text-4xl">
            {title}
          </h1>
          <p className="mb-7 mt-3 text-[15px] leading-6 text-muted-foreground">{sub}</p>
          {children}
        </div>
      </section>
      <aside
        aria-label="About Jot"
        className="relative isolate m-4 ml-0 hidden min-w-0 lg:sticky lg:top-4 lg:h-[calc(100svh-2rem)] overflow-hidden flex-col justify-center rounded-[28px] bg-sky px-8 pt-16 pb-28 lg:flex xl:px-12"
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <PixelArt cols={120} rows={160} cells={scenes[variant]} fit="cover" soft />
        </div>
        <div className="mx-auto w-full max-w-lg">
          <h2 className="whitespace-pre-line font-display text-5xl font-medium leading-[0.98] tracking-[-0.05em] text-white [text-shadow:0_3px_0_rgba(0,50,120,.18)] xl:text-[56px]">
            {story.title}
          </h2>
          <p className="on-sky mb-2 mt-5 max-w-sm text-base leading-7 text-white">{story.body}</p>
          <div aria-hidden="true" className="mx-auto w-full max-w-[min(100%,42svh)]">
            <AuthArtwork variant={variant} />
          </div>
        </div>
      </aside>
    </main>
  );
}
