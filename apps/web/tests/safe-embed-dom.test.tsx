import { afterEach, beforeAll, expect, test } from "bun:test";
import { Window } from "happy-dom";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { SafeEmbed } from "../src/components/safe-embed";
let root: Root | undefined;
beforeAll(() => {
  const window = new Window({ url: "http://localhost/" });
  for (const [key, value] of Object.entries({
    window,
    document: window.document,
    HTMLElement: window.HTMLElement,
    IS_REACT_ACT_ENVIRONMENT: true,
  }))
    Object.defineProperty(globalThis, key, { value, configurable: true });
});
afterEach(async () => {
  if (root) await act(async () => root!.unmount());
  root = undefined;
});
test("media connects only after reader action and supplies origin referrer required by YouTube", async () => {
  const container = document.createElement("div");
  document.body.replaceChildren(container);
  root = createRoot(container);
  await act(async () => root!.render(<SafeEmbed url="https://youtube.com/watch?v=dQw4w9WgXcQ" />));
  expect(container.querySelector("iframe")).toBeNull();
  await act(async () => container.querySelector("button")!.click());
  const frame = container.querySelector("iframe")!;
  expect(frame.src).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
  expect(frame.getAttribute("referrerpolicy")).toBe("strict-origin-when-cross-origin");
  expect(frame.getAttribute("sandbox")).not.toContain("allow-top-navigation");
});
