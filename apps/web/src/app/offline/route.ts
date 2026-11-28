export function GET() {
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline library · Jot</title><link rel="manifest" href="/manifest.webmanifest"><style>body{margin:0;background:#f4f9ff;color:#16140f;font-family:"General Sans",system-ui,sans-serif}main{max-width:760px;margin:48px auto;padding:24px}section{background:#fff;border:1px solid #dbe8f5;border-radius:14px;padding:20px;margin:16px 0}a{color:#0866ff}button{background:#e3f2ff;border:1px solid #dbe8f5;border-radius:20px;padding:10px 16px;cursor:pointer}h1{font-size:32px}p{line-height:1.6}button:focus-visible,a:focus-visible{outline:3px solid #3fa9ff}small{color:#5f6b7a}</style></head><body><main><a href="/discover">Jot · discover</a><h1>your offline library.</h1><p>Download public articles from their reading pages. Account and editor screens are never saved here.</p><p id="status" role="status">loading downloads…</p><div id="items"></div><button id="clear" type="button">remove all downloads</button><p><small>Downloaded content can remain on this device while offline. Removed articles are reconciled when you reconnect.</small></p></main><script src="/offline.js" defer></script></body></html>`,
    {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-cache",
        "X-Robots-Tag": "noindex",
      },
    },
  );
}
