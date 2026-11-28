import type { ReactNode } from "react";
import { LegalArtwork } from "./legal-artwork";
import { Footer, Header } from "@/components/shell";

export type LegalSection = { id: string; title: string; body: ReactNode };

/** Quiet document layout with accessible navigation and restrained motion. */
export function Legal({
  title,
  updated,
  intro,
  sections,
}: {
  title: string;
  updated: string;
  intro: ReactNode;
  sections: LegalSection[];
}) {
  return (
    <>
      <Header />
      <main>
        <LegalArtwork privacy={title === "Privacy"} />
        <div className="mx-auto max-w-6xl px-5 py-12 md:px-8 md:py-16">
          <header className="legal-enter mb-12 lg:ml-[252px]">
            <div>
              <p className="mb-4 text-sm text-muted-foreground">Last updated {updated}</p>
              <h1 className="font-display text-4xl font-semibold tracking-tight md:text-5xl">
                {title}
              </h1>
            </div>
          </header>

          <div className="legal-enter relative grid items-start gap-8 lg:grid-cols-[220px_minmax(0,1fr)]">
            <aside className="hidden lg:sticky lg:top-24 lg:block">
              <nav aria-label="On this page">
                <p className="text-sm font-medium text-foreground">On this page</p>
                <ol className="mt-3 grid gap-1 text-sm">
                  {sections.map((section) => (
                    <li key={section.id}>
                      <a
                        href={`#${section.id}`}
                        className="block rounded-lg px-2 py-1 text-muted-foreground transition-[color,background-color,transform] duration-200 hover:bg-sky-soft hover:text-foreground motion-safe:hover:translate-x-1 focus-visible:bg-sky-soft focus-visible:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-deep motion-reduce:transition-none"
                      >
                        {section.title}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            </aside>
            <div>
              <article className="max-w-[68ch] leading-7 text-muted-foreground [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-4 [&_a]:decoration-border [&_a]:transition-colors [&_a:hover]:text-sky-deep [&_a:hover]:decoration-current [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-4 motion-reduce:[&_a]:transition-none [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_p+p]:mt-3 [&_strong]:font-medium [&_strong]:text-foreground [&_ul]:mt-3 [&_ul]:space-y-2">
                <div className="text-lg leading-8 text-foreground">{intro}</div>
                {sections.map((section) => (
                  <section
                    key={section.id}
                    id={section.id}
                    className="mt-10 scroll-mt-24 border-t border-border pt-8 transition-colors duration-300 target:border-sky-deep motion-reduce:transition-none"
                  >
                    <h2 className="mb-3 font-display text-2xl font-semibold tracking-[-0.035em] text-foreground">
                      {section.title}
                    </h2>
                    {section.body}
                  </section>
                ))}
              </article>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
