/** Return only provider-owned frame URLs assembled from validated content IDs. */
export function embedURL(raw: string): { src: string; title: string } | null {
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" || u.username || u.password || u.port) return null;
    const host = u.hostname.replace(/^www\./, "");
    const parts = u.pathname.split("/").filter(Boolean);
    let id: string | undefined;
    if (host === "youtube.com" || host === "youtu.be") {
      id = host === "youtu.be" ? parts[0] : u.searchParams.get("v") || parts[1];
      if (id && /^[\w-]{11}$/.test(id))
        return { src: `https://www.youtube-nocookie.com/embed/${id}`, title: "YouTube video" };
    }
    if (host === "vimeo.com" && /^\d+$/.test(parts[0] || ""))
      return { src: `https://player.vimeo.com/video/${parts[0]}`, title: "Vimeo video" };
    if (
      host === "open.spotify.com" &&
      ["track", "album", "playlist", "episode", "show"].includes(parts[0]) &&
      /^[a-zA-Z0-9]+$/.test(parts[1] || "")
    )
      return {
        src: `https://open.spotify.com/embed/${parts[0]}/${parts[1]}`,
        title: "Spotify player",
      };
    if (host === "soundcloud.com" && parts.length === 2 && parts.every((p) => /^[\w-]+$/.test(p)))
      return {
        src: `https://w.soundcloud.com/player/?url=${encodeURIComponent(u.origin + u.pathname)}`,
        title: "SoundCloud player",
      };
    if (
      host === "codepen.io" &&
      /^[\w-]+$/.test(parts[0] || "") &&
      parts[1] === "pen" &&
      /^[\w-]+$/.test(parts[2] || "")
    )
      return {
        src: `https://codepen.io/${parts[0]}/embed/${parts[2]}?default-tab=result`,
        title: "CodePen example",
      };
    return null;
  } catch {
    return null;
  }
}
