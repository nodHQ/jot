"use client";
import { ArrowUpRight } from "@phosphor-icons/react";
import { useState } from "react";
import { embedURL } from "@/lib/embeds";
import { Button } from "./ui/button";
export function SafeEmbed({ url }: { url: string }) {
  const frame = embedURL(url);
  const [loaded, setLoaded] = useState(false);
  return (
    <div className="not-prose my-8 overflow-hidden rounded-2xl border border-border bg-card font-sans">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <span className="text-sm font-medium">{frame?.title || "linked content"}</span>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
        >
          open original <ArrowUpRight aria-hidden="true" className="size-4" />
        </a>
      </div>
      {frame &&
        (loaded ? (
          <iframe
            title={frame.title}
            src={frame.src}
            loading="lazy"
            sandbox="allow-scripts allow-same-origin allow-presentation"
            allow="fullscreen; encrypted-media"
            referrerPolicy="strict-origin-when-cross-origin"
            className="block aspect-video w-full border-0"
          />
        ) : (
          <div className="space-y-3 p-5 sm:p-6">
            <Button variant="secondary" onClick={() => setLoaded(true)}>
              load {frame.title}
            </Button>
            <p className="mt-1 text-xs text-muted-foreground">
              Loading connects to the content provider.
            </p>
          </div>
        ))}
      {loaded && (
        <p className="px-5 py-3 text-xs leading-5 text-muted-foreground">
          Video unavailable? Open the original to watch on the provider’s site.
        </p>
      )}
    </div>
  );
}
