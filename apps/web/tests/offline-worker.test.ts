import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

test("offline worker serves only downloaded public pages and never intercepts account requests", async () => {
  const handlers: Record<string, (event: any) => void> = {};
  const stored = new Map([
    ["https://jot.test/@author/downloaded", new Response("saved article")],
    ["https://jot.test/offline", new Response("offline library")],
  ]);
  runInNewContext(readFileSync(new URL("../public/sw.js", import.meta.url), "utf8"), {
    self: {
      location: { origin: "https://jot.test" },
      addEventListener: (name: string, fn: any) => {
        handlers[name] = fn;
      },
    },
    URL,
    Response,
    fetch: async () => {
      throw new Error("offline");
    },
    caches: {
      open: async () => ({
        match: async (key: string) => stored.get(new URL(key, "https://jot.test").href)?.clone(),
      }),
    },
  });
  async function navigate(path: string) {
    let response: Promise<Response> | undefined;
    handlers.fetch({
      request: { url: `https://jot.test${path}`, method: "GET", mode: "navigate" },
      respondWith: (value: Promise<Response>) => {
        response = value;
      },
    });
    return response ? await (await response).text() : undefined;
  }
  expect(await navigate("/@author/downloaded")).toBe("saved article");
  expect(await navigate("/@author/not-downloaded")).toBe("offline library");
  for (const path of [
    "/api/me",
    "/api/posts/private",
    "/editor/secret",
    "/settings",
    "/login",
    "/lists/private",
  ]) {
    expect(await navigate(path)).toBeUndefined();
  }
});
