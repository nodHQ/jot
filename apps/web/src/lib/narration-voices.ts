/** Browser voices have no gender field; prefer known female voices without guessing unknown names. */
export function preferredVoice<T extends { name: string; lang: string; voiceURI: string }>(
  voices: T[],
): T | undefined {
  const english = voices.filter((voice) => /^en[-_]/i.test(voice.lang));
  return (
    english.find((voice) =>
      /Jenny|Aria|Ava|Samantha|Serena|Karen|Moira|Tessa|Victoria|Google UK English Female/i.test(
        voice.name,
      ),
    ) ??
    english[0] ??
    voices[0]
  );
}

/** Keep sentence pauses and avoid cutting words in the middle of an utterance. */
export function narrationChunks(text: string, limit = 1500): string[] {
  const chunks: string[] = [];
  let remaining = text.trim();
  while (remaining.length > limit) {
    const prefix = remaining.slice(0, limit);
    const sentence = Math.max(
      prefix.lastIndexOf(". "),
      prefix.lastIndexOf("! "),
      prefix.lastIndexOf("? "),
      prefix.lastIndexOf("\n"),
    );
    const boundary = sentence > limit / 3 ? sentence + 1 : prefix.lastIndexOf(" ");
    const end = boundary > 0 ? boundary : limit;
    chunks.push(remaining.slice(0, end));
    remaining = remaining.slice(end).trimStart();
  }
  if (remaining) chunks.push(remaining);
  return chunks;
}
