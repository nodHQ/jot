"use client";
import { motion } from "motion/react";
import { Critter, type CritterKind } from "@/components/world/critters";
import { PixelArt } from "@/components/world/pixel";
import { frameSky } from "@/components/world/pixel-sky";
import { Reveal } from "./reveal";

const features: { kind: CritterKind; title: string; body: string }[] = [
  {
    kind: "book",
    title: "code, tables, and task lists.",
    body: "code blocks highlighted in common languages, with tables and task lists right next to your words.",
  },
  {
    kind: "page",
    title: "Markdown import and export.",
    body: "paste Markdown and it renders. import a .md file, export one back out, and drop PNG, JPEG, GIF or WebP images straight in.",
  },
  {
    kind: "star",
    title: "published edition history.",
    body: "restore an earlier published edition to your draft. review it before replacing the live page.",
  },
  {
    kind: "bookmark",
    title: "autosave, with a recovery copy.",
    body: "drafts save as you type, with browser recovery for unsaved changes and conflict checks when a page changes in another tab.",
  },
  {
    kind: "letter",
    title: "writing assistance you control.",
    body: "ask AI questions about your draft or request an edit. review proposed changes before applying them.",
  },
  {
    kind: "plane",
    title: "RSS and link previews.",
    body: "public pages go into RSS and the sitemap. add a subtitle and cover for richer link previews.",
  },
  {
    kind: "heart",
    title: "scheduled publishing.",
    body: "set a future publishing time. your current edition stays live while the next one waits to publish.",
  },
  {
    kind: "page",
    title: "your own domain.",
    body: "where custom domains are enabled, connect a domain you own and publish under your own address.",
  },
];

export function Features() {
  return (
    <section className="landing-container landing-section">
      <Reveal>
        <div className="relative isolate overflow-hidden rounded-[28px] px-4 pb-40 pt-6 md:rounded-[36px] md:px-8 md:pb-48 md:pt-8">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
            <PixelArt {...frameSky} fit="cover" soft />
            <Critter
              kind="plane"
              className="absolute bottom-24 left-[12%] size-12 -rotate-12 animate-[hop_3s_ease-in-out_infinite] motion-reduce:animate-none"
            />
            <Critter
              kind="page"
              blinkDelay={-2}
              className="absolute bottom-14 right-[16%] size-14 animate-[hop_2.6s_ease-in-out_-1s_infinite] motion-reduce:animate-none"
            />
            <Critter
              kind="heart"
              blinkDelay={-1}
              className="absolute bottom-10 left-[46%] hidden size-10 animate-[hop_3.4s_ease-in-out_-2s_infinite] motion-reduce:animate-none sm:block"
            />
          </div>
          <div className="mx-auto max-w-5xl rounded-3xl bg-white p-6 shadow-[0_30px_60px_-30px_rgba(0,40,100,.5)] md:p-8">
            <h2 className="font-display text-4xl font-medium leading-[1.03] tracking-[-0.045em] md:text-[56px]">
              tools for longer-term writing.
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
              keep control of your drafts, published editions, and how readers find your work.
            </p>
            <ul className="mt-8 grid gap-x-12 md:mt-12 gap-y-8 md:grid-cols-2">
              {features.map((feature, i) => (
                <motion.li
                  key={feature.title}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.6 }}
                  transition={{ duration: 0.45, delay: (i % 2) * 0.08 + Math.floor(i / 2) * 0.06 }}
                  className="group flex gap-4"
                >
                  <Critter
                    kind={feature.kind}
                    blinkDelay={-i * 0.7}
                    className="mt-0.5 size-9 transition-transform duration-300 ease-[cubic-bezier(.3,.7,.4,1.6)] group-hover:-translate-y-1 group-hover:-rotate-12 group-hover:scale-110 motion-reduce:transform-none"
                  />
                  <div>
                    <h3 className="font-display text-lg font-semibold tracking-[-0.02em]">
                      {feature.title}
                    </h3>
                    <p className="mt-1 leading-relaxed text-muted-foreground">{feature.body}</p>
                  </div>
                </motion.li>
              ))}
            </ul>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
