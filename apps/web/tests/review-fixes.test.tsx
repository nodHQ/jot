import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { mockNavigation } from "./mock-navigation";

mockNavigation();

const { Header } = await import("../src/components/shell");

test("header uses the Jot brand without GitHub navigation", () => {
  const html = renderToStaticMarkup(<Header />);
  expect(html).toContain(">Jot<");
  expect(html).not.toContain('href="https://github.com/toovinod/jot"');
});
