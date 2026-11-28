(async () => {
  const PAGES = "jot-offline-pages-v1",
    ASSETS = "jot-offline-assets-v1",
    status = document.getElementById("status"),
    items = document.getElementById("items");
  async function render() {
    try {
      if (!("caches" in window)) {
        status.textContent = "Offline storage is unavailable in this browser.";
        return;
      }
      if (navigator.onLine) {
        try {
          const session = await fetch("/api/me", { cache: "no-store" });
          if (session.ok || session.status === 401) {
            const user = session.ok ? await session.json() : null;
            const current = user?.id || "anonymous",
              previous = localStorage.getItem("jot:offline-owner");
            if (previous && previous !== current) {
              await caches.delete(PAGES);
              await caches.delete(ASSETS);
            }
            localStorage.setItem("jot:offline-owner", current);
          }
        } catch {}
      }
      const cache = await caches.open(PAGES);
      items.replaceChildren();
      const keys = await cache.keys();
      let bytes = 0;
      for (const key of keys) {
        const response = await cache.match(key);
        if (!response) continue;
        bytes += (await response.clone().arrayBuffer()).byteLength;
        const card = document.createElement("section"),
          link = document.createElement("a"),
          remove = document.createElement("button");
        link.href = new URL(key.url).pathname;
        try {
          link.textContent = decodeURIComponent(response.headers.get("X-Jot-Title") || "article");
        } catch {
          link.textContent = "article";
        }
        remove.textContent = "remove download";
        remove.style.marginLeft = "16px";
        remove.onclick = async () => {
          await cache.delete(key);
          await render();
        };
        card.append(link, remove);
        if (navigator.onLine) {
          try {
            const result = await fetch(
              `/api/public/${encodeURIComponent(response.headers.get("X-Jot-Author"))}/${encodeURIComponent(response.headers.get("X-Jot-Slug"))}`,
              { cache: "no-store", credentials: "omit" },
            );
            if (result.status === 404) {
              await cache.delete(key);
              continue;
            }
            if (result.ok) {
              const post = await result.json();
              if (post.visibility !== "public") {
                await cache.delete(key);
                continue;
              }
              if (post.updatedAt !== response.headers.get("X-Jot-Updated")) {
                const note = document.createElement("p");
                note.textContent =
                  "A newer edition is available. Open the article and download it again.";
                card.append(note);
              }
            }
          } catch {}
        }
        items.append(card);
      }
      status.textContent = items.children.length
        ? `${items.children.length} downloaded articles · ${(bytes / 1024 / 1024).toFixed(1)} MB of article text, plus images and styles.`
        : "No downloaded articles yet.";
    } catch {
      status.textContent =
        "Could not read offline storage. Browser storage permissions may be restricted.";
    }
  }
  document.getElementById("clear").onclick = async () => {
    await caches.delete(PAGES);
    await caches.delete(ASSETS);
    await render();
  };
  window.addEventListener("online", () => void render());
  window.addEventListener("storage", (event) => {
    if (event.key === "jot:session-changed") void render();
  });
  await render();
})();
