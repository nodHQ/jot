"use client";
import { useState } from "react";
import type { Editor } from "@tiptap/react";
import { api, send } from "@/lib/api";
import { cleanClipboardHTML } from "@/lib/paste";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../ui/dialog";
export function ArticleImport({
  editor,
  disabled,
  beginPendingWork,
  isOperationBlocked,
  onTitle,
}: {
  editor: Editor;
  disabled: boolean;
  beginPendingWork: () => () => void;
  isOperationBlocked: () => boolean;
  onTitle?: (title: string) => boolean;
}) {
  const [open, setOpen] = useState(false),
    [url, setUrl] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [preview, setPreview] = useState<{
      html: string;
      text: string;
      title: string;
      source: string;
    } | null>(null);
  return (
    <>
      <Button size="sm" variant="tertiary" disabled={disabled} onClick={() => setOpen(true)}>
        import URL
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>import an article</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Preview the extracted article before appending it to your draft. Only import writing you
            have permission to republish.
          </p>
          <form
            className="flex gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setError("");
              setPreview(null);
              try {
                const result = await api<{ html: string; sourceUrl: string }>("/import", {
                  method: "POST",
                  body: send({ url }),
                });
                const doc = new DOMParser().parseFromString(result.html, "text/html");
                doc
                  .querySelectorAll(
                    "script,style,iframe,form,nav,header,footer,aside,link,meta,object,embed",
                  )
                  .forEach((n) => n.remove());
                const root = doc.querySelector("article") || doc.querySelector("main") || doc.body;
                for (const el of root.querySelectorAll("a[href],img[src]")) {
                  const attr = el.tagName === "IMG" ? "src" : "href";
                  try {
                    const value = new URL(el.getAttribute(attr) || "", result.sourceUrl);
                    if (!["http:", "https:"].includes(value.protocol)) el.removeAttribute(attr);
                    else el.setAttribute(attr, value.href);
                  } catch {
                    el.removeAttribute(attr);
                  }
                }
                const { html } = cleanClipboardHTML(root.innerHTML);
                setPreview({
                  html,
                  text: root.textContent || "",
                  title: doc.querySelector("title")?.textContent || "",
                  source: result.sourceUrl,
                });
              } catch (e) {
                setError(e instanceof Error ? e.message : "Import failed");
              } finally {
                setBusy(false);
              }
            }}
          >
            <Input
              aria-label="Article URL"
              required
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://…"
            />
            <Button disabled={busy}>{busy ? "fetching…" : "preview"}</Button>
          </form>
          {error && (
            <p role="alert" className="text-destructive">
              {error}
            </p>
          )}
          {preview && (
            <>
              <h3>{preview.title}</h3>
              <div className="max-h-72 overflow-auto whitespace-pre-wrap rounded-xl bg-muted p-3 text-sm">
                {preview.text}
              </div>
              <p className="break-all text-xs">Source: {preview.source}</p>
              <Button
                disabled={disabled || busy}
                onClick={() => {
                  if (isOperationBlocked()) return;
                  const finish = beginPendingWork();
                  try {
                    onTitle?.(preview.title);
                    editor
                      .chain()
                      .focus()
                      .insertContentAt(editor.state.doc.content.size, preview.html)
                      .run();
                    setOpen(false);
                  } finally {
                    finish();
                  }
                }}
              >
                append to draft
              </Button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
