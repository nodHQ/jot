import { expect, test } from "bun:test";
import { preferredVoice, narrationChunks } from "../src/lib/narration-voices";
test("prefers an available known female voice and handles missing voices", () => {
  const voices = [
    { name: "Alex", lang: "en-US", voiceURI: "a" },
    { name: "Samantha", lang: "en-US", voiceURI: "s" },
  ];
  expect(preferredVoice(voices)?.voiceURI).toBe("s");
  expect(preferredVoice([])).toBeUndefined();
  expect(preferredVoice([voices[0]])?.voiceURI).toBe("a");
});
test("narration splits at sentence boundaries without losing text", () => {
  const text = "A calm opening sentence. Another sentence follows. The ending stays intact.";
  const chunks = narrationChunks(text, 40);
  expect(chunks.join(" ")).toBe(text);
  expect(chunks[0]).toBe("A calm opening sentence.");
  expect(chunks.every((chunk) => chunk.length <= 40)).toBe(true);
  expect(narrationChunks("  ")).toEqual([]);
});
