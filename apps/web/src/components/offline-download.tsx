"use client";
import { useState } from "react";
import type { Post } from "@jot/contracts";
import { downloadArticle } from "@/lib/offline";
import { Button } from "./ui/button";
export function OfflineDownload({ post }: { post: Post }) {
  const [busy, setBusy] = useState(false),
    [notice, setNotice] = useState("");
  if (post.visibility !== "public") return null;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        variant="secondary"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setNotice("");
          try {
            const result = await downloadArticle(post);
            setNotice(
              result.missing
                ? "Article saved; some assets could not be downloaded."
                : "Article downloaded for offline reading.",
            );
          } catch (e) {
            setNotice(e instanceof Error ? e.message : "Download failed");
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "downloading…" : "download for offline reading"}
      </Button>
      <a href="/offline" className="text-primary underline">
        offline library
      </a>
      {notice && (
        <p role="status" className="w-full text-sm">
          {notice}
        </p>
      )}
    </div>
  );
}
