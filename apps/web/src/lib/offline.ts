import type { Post } from "@jot/contracts";
export const offlinePages = "jot-offline-pages-v1",
  offlineAssets = "jot-offline-assets-v1";
export async function clearOffline() {
  if (typeof caches === "undefined") return;
  await Promise.all([caches.delete(offlinePages), caches.delete(offlineAssets)]);
}
const escape = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );
export async function downloadArticle(post: Post) {
  if (post.visibility !== "public") throw new Error("Only public articles can be downloaded.");
  if (!("serviceWorker" in navigator) || typeof caches === "undefined")
    throw new Error("Offline reading is unavailable in this browser.");
  await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;
  const owner = localStorage.getItem("jot:offline-owner");
  const assertOwner = () => {
    if (localStorage.getItem("jot:offline-owner") !== owner)
      throw new Error("Your account changed. Download the article again.");
  };
  const article = document.querySelector("article");
  if (!article) throw new Error("Article content is not ready.");
  const clone = article.cloneNode(true) as HTMLElement;
  clone
    .querySelectorAll("script,iframe,form,button,input,textarea,select")
    .forEach((n) => n.remove());
  clone.querySelectorAll("*").forEach((node) => {
    for (const a of [...node.attributes]) if (a.name.startsWith("on")) node.removeAttribute(a.name);
  });
  const pages = await caches.open(offlinePages);
  if ((await pages.keys()).length >= 50 && !(await pages.match(location.pathname)))
    throw new Error("Your offline library holds 50 pages. Remove a download first.");
  const assets = await caches.open(offlineAssets);
  let missing = 0;
  const css = [...document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')]
    .map((n) => n.href)
    .filter((href) =>
      [location.origin, "https://api.fontshare.com"].includes(new URL(href).origin),
    );
  const urls = [
    ...css,
    ...[...clone.querySelectorAll<HTMLImageElement>("img")].map((n) => n.src),
    "/offline",
    "/offline.js",
    "/icon.svg",
  ];
  const queue = new Set(urls);
  let downloadedBytes = 0;
  for (const url of queue) {
    assertOwner();
    try {
      const response = await fetch(url, { credentials: "omit" });
      if (!response.ok || response.type === "opaque") throw new Error();
      const bytes = await response.arrayBuffer();
      if (bytes.byteLength > 10 * 1024 * 1024) throw new Error();
      downloadedBytes += bytes.byteLength;
      if (downloadedBytes > 30 * 1024 * 1024)
        throw new Error("Article assets exceed the download limit");
      assertOwner();
      await assets.put(url, new Response(bytes, { headers: response.headers }));
      if (response.headers.get("Content-Type")?.includes("text/css")) {
        const content = new TextDecoder().decode(bytes);
        for (const match of content.matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
          try {
            const asset = new URL(match[1], new URL(url, location.href));
            if (
              [location.origin, "https://cdn.fontshare.com", "https://api.fontshare.com"].includes(
                asset.origin,
              ) &&
              /\.(woff2?|ttf|otf)(\?|$)/.test(asset.pathname)
            )
              queue.add(asset.href);
          } catch {}
        }
      }
    } catch {
      missing++;
    }
  }
  const title = escape(post.title),
    path = location.pathname;
  const html = `<!doctype html><html lang="en" class="${escape(document.documentElement.className)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · Jot offline</title>${css.map((href) => `<link rel="stylesheet" href="${escape(href)}">`).join("")}<style>body{margin:0;background:#f4f9ff;color:#16140f;font-family:General Sans,system-ui,sans-serif}nav{padding:20px}article{max-width:1200px;margin:auto;padding:24px}img{max-width:100%;height:auto}pre{overflow:auto}nav a{color:#0866ff}</style></head><body class="${escape(document.body.className)}"><nav><a href="/offline">your offline library</a> · downloaded ${new Date().toLocaleDateString()} · <a href="${escape(path)}">check for updates online</a></nav>${clone.outerHTML}<footer style="padding:24px">Downloaded public edition. Changes and removals are checked when you reconnect.${missing ? " Some images were unavailable for download." : ""}</footer></body></html>`;
  assertOwner();
  await pages.put(
    path,
    new Response(html, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "X-Jot-Title": encodeURIComponent(post.title),
        "X-Jot-Author": post.author.username,
        "X-Jot-Slug": post.slug,
        "X-Jot-Updated": post.updatedAt,
        "X-Jot-Post": post.id,
      },
    }),
  );
  return { missing };
}
