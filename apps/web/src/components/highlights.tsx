"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import type { Highlight } from "@jot/contracts";
import { api, send } from "@/lib/api";
import { useSession } from "./providers";
import { Button } from "./ui/button";
export function Highlights({ postId }: { postId?: string }) {
  const { user } = useSession();
  const [items, setItems] = useState<Highlight[]>([]),
    [quote, setQuote] = useState(""),
    [context, setContext] = useState({ prefix: "", suffix: "" }),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function load() {
    try {
      setItems(
        (await api<{ items: Highlight[] }>(`/me/highlights${postId ? `?postId=${postId}` : ""}`))
          .items,
      );
    } catch (e) {
      setError(String(e));
    }
  }
  useEffect(() => {
    if (user) void load();
  }, [postId, user?.id]);
  useEffect(() => {
    if (!postId || !user) return;
    const selection = () => {
      const s = window.getSelection();
      const article = document.querySelector("[data-jot-content]");
      if (s?.rangeCount && article?.contains(s.anchorNode) && article.contains(s.focusNode)) {
        const range = s.getRangeAt(0);
        setContext({
          prefix:
            range.startContainer.nodeType === 3
              ? (range.startContainer.textContent || "").slice(0, range.startOffset).slice(-80)
              : "",
          suffix:
            range.endContainer.nodeType === 3
              ? (range.endContainer.textContent || "").slice(range.endOffset, range.endOffset + 80)
              : "",
        });
      }
      setQuote(
        s && article?.contains(s.anchorNode) && article.contains(s.focusNode)
          ? s.toString().trim().slice(0, 4000)
          : "",
      );
    };
    document.addEventListener("selectionchange", selection);
    return () => document.removeEventListener("selectionchange", selection);
  }, [postId, user?.id]);
  if (!user) return null;
  return (
    <section className="space-y-3">
      <h2 className="font-display text-xl">your highlights</h2>
      {postId && (
        <>
          <p className="text-sm text-muted-foreground">
            Select a passage in the article, then save it here. Highlights are private.
          </p>
          <Button
            variant="secondary"
            disabled={busy || !quote}
            onClick={async () => {
              setBusy(true);
              setError("");
              try {
                await api("/me/highlights", {
                  method: "POST",
                  body: send({ postId, quote, ...context }),
                });
                setQuote("");
                await load();
              } catch (e) {
                setError(String(e));
              } finally {
                setBusy(false);
              }
            }}
          >
            save selected passage
          </Button>
        </>
      )}
      {error && (
        <p role="alert">
          {error}
          <Button onClick={() => void load()}>retry</Button>
        </p>
      )}
      {!items.length && !error && (
        <p className="text-sm text-muted-foreground">No saved passages yet.</p>
      )}
      {items.map((h) => (
        <div key={h.id} className="rounded-xl border border-border p-4">
          <blockquote className="whitespace-pre-wrap border-l-2 border-primary pl-3">
            {h.quote}
          </blockquote>
          {h.detached && (
            <p className="text-sm text-muted-foreground">
              This passage changed or can no longer be located uniquely.
            </p>
          )}
          <Link className="text-primary underline" href={`/@${h.username}/${h.slug}`}>
            {h.title}
          </Link>
          <div className="mt-2 flex gap-2">
            <Button
              variant="tertiary"
              size="sm"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await api(`/me/highlights/${h.id}`, { method: "DELETE" });
                  await load();
                } catch (e) {
                  setError(String(e));
                } finally {
                  setBusy(false);
                }
              }}
            >
              remove highlight
            </Button>
            {postId && (
              <Button
                variant="tertiary"
                size="sm"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(`“${h.quote}”`);
                  } catch {
                    setError("Could not copy passage.");
                  }
                }}
              >
                copy quote
              </Button>
            )}
          </div>
        </div>
      ))}
    </section>
  );
}
