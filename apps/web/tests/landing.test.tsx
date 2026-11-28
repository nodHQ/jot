import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { Hero } from "../src/components/landing/hero";
import { Features } from "../src/components/landing/features";
import { HowItWorks } from "../src/components/landing/how-it-works";
import { Readers } from "../src/components/landing/readers";
import { Closing } from "../src/components/landing/closing";

const text = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replaceAll("&#x27;", "'")
    .replace(/\s+/g, " ");

test("hero says what jot does", () => {
  const html = text(renderToStaticMarkup(<Hero />));
  expect(html).toContain("paste the mess.");
  expect(html).toContain("publish the page.");
  expect(html).toContain(
    "write and publish articles with a visual editor, Markdown support, and a page you can make your own.",
  );
  expect(html).toContain("browse pages");
});

test("features name the eight real capabilities", () => {
  const html = renderToStaticMarkup(<Features />);
  expect(html.match(/<li/g)).toHaveLength(8);
  for (const heading of [
    "code, tables, and task lists.",
    "Markdown import and export.",
    "published edition history.",
    "autosave, with a recovery copy.",
    "writing assistance you control.",
    "RSS and link previews.",
    "scheduled publishing.",
    "your own domain.",
  ])
    expect(text(html)).toContain(heading);
  expect(text(html)).toContain("browser recovery for unsaved changes");
  expect(text(html)).toContain("restore an earlier published edition to your draft");
  expect(text(html)).toContain(
    "your current edition stays live while the next one waits to publish.",
  );
  expect(text(html)).toContain("add a subtitle and cover for richer link previews.");
  expect(text(html)).not.toMatch(/nothing gets lost|every edition kept|survives a closed tab/);
  expect(text(html)).toContain("review proposed changes before applying them.");
  expect(text(html)).toContain("PNG, JPEG, GIF or WebP");
  expect(text(html)).toContain("where custom domains are enabled");
});

test("how it works is anchored and has three stops", () => {
  const html = renderToStaticMarkup(<HowItWorks />);
  expect(html).toContain('id="how"');
  for (const stop of ["paste it in", "give it a look", "publish it"])
    expect(text(html)).toContain(stop);
  expect(text(html)).toContain("paste formatted text or import Markdown.");
  expect(text(html)).not.toContain("Notion");
});

test("landing sections leave handles to the product", () => {
  for (const section of [<Hero key="h" />, <HowItWorks key="w" />, <Features key="f" />])
    expect(renderToStaticMarkup(section)).not.toContain("/@");
});

test("landing copy makes no claims jot cannot keep", () => {
  const all = text(
    [
      <Hero key="h" />,
      <Features key="f" />,
      <HowItWorks key="w" />,
      <Readers key="r" />,
      <Closing key="c" />,
    ]
      .map((node) => renderToStaticMarkup(node))
      .join(" "),
  );
  expect(all).not.toMatch(/\bfree\b/i);
  expect(all).not.toMatch(/analytics/i);
  expect(all).not.toMatch(/table from Notion/i);
  expect(all).not.toContain("leaving takes one click");
  expect(all).not.toContain("Notion");
  expect(all).not.toContain("min read");
  expect(all).toContain("readers can bookmark articles, leave comments");
  expect(all).toContain("subscribe by email when email delivery is enabled");
  expect(all).not.toMatch(/fictional|simulated|example:/i);
  expect(all).toContain("unsubscribe");
  expect(all).toContain("you're getting this because you subscribed to Harper.");
  expect(all).toContain("your notes are already a post.");
});
