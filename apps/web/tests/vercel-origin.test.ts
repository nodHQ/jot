import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { upstreamHeaders } from "../src/lib/upstream-headers";

test("server API reads carry the configured origin credential without reader credentials", () => {
  const original = process.env.API_PROXY_SECRET;
  try {
    delete process.env.API_PROXY_SECRET;
    expect(upstreamHeaders()).toEqual({});
    process.env.API_PROXY_SECRET = "test-origin-credential";
    expect(upstreamHeaders()).toEqual({ "X-Jot-Proxy-Token": "test-origin-credential" });
  } finally {
    if (original === undefined) delete process.env.API_PROXY_SECRET;
    else process.env.API_PROXY_SECRET = original;
  }
});

test("edge transforms overwrite origin credentials only for backend routes", () => {
  const config = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8"));
  const route = config.routes[0];
  const backend = new RegExp(`^${route.src}$`);
  for (const path of [
    "/api/health",
    "/api/uploads",
    "/media/photo.png",
    "/rss.xml",
    "/@maya/rss.xml",
  ])
    expect(backend.test(path)).toBe(true);
  for (const path of ["/", "/login", "/editor/123", "/@maya/a-post", "/_next/static/app.js"])
    expect(backend.test(path)).toBe(false);
  expect(route.continue).toBe(true);
  expect(route.transforms).toEqual([
    {
      type: "request.headers",
      op: "set",
      target: { key: "x-jot-proxy-token" },
      args: "$API_PROXY_SECRET",
      env: ["API_PROXY_SECRET"],
    },
  ]);
  expect(route.headers).toBeUndefined();
});
