import { expect, test } from "bun:test";
import { embedURL } from "../src/lib/embeds";
test("embeds use constrained provider URLs and never arbitrary frame hosts", () => {
  expect(embedURL("https://youtube.com/watch?v=dQw4w9WgXcQ")?.src).toBe(
    "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
  );
  expect(embedURL("https://youtube.com.evil.test/watch?v=dQw4w9WgXcQ")).toBeNull();
  expect(embedURL("https://user:pass@youtube.com/watch?v=dQw4w9WgXcQ")).toBeNull();
  expect(embedURL("javascript:alert(1)")).toBeNull();
  expect(embedURL("https://vimeo.com/12345")?.src).toBe("https://player.vimeo.com/video/12345");
  expect(embedURL("https://open.spotify.com/track/abc123")?.src).toContain("/embed/track/abc123");
  expect(embedURL("https://codepen.io/name/pen/abc")?.src).toContain("/embed/abc");
});
