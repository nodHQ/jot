"use client";
import { useState } from "react";
import { documentText, type DraftHistoryPage, type DraftSnapshot } from "@jot/contracts";
import { api } from "@/lib/api";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { RichDocument } from "../document";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../ui/dialog";
import { useEditorController } from "./editor-controller";

export function DraftHistory() {
  const { post, snapshot, busy, uploads, restoreRevision, createCheckpoint } =
    useEditorController();
  const [items, setItems] = useState<DraftSnapshot[]>([]),
    [cursor, setCursor] = useState<number | null>(null);
  const [loading, setLoading] = useState(false),
    [error, setError] = useState(""),
    [name, setName] = useState("");
  const [selected, setSelected] = useState<DraftSnapshot | null>(null),
    [compare, setCompare] = useState(false);
  async function load(before?: number) {
    setLoading(true);
    setError("");
    try {
      const page = await api<DraftHistoryPage>(
        `/posts/${post.id}/draft-history${before ? `?before=${before}` : ""}`,
      );
      setItems((old) => (before ? [...old, ...page.items] : page.items));
      setCursor(page.nextCursor);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load draft history");
    } finally {
      setLoading(false);
    }
  }

  async function preview(id: number) {
    setError("");
    try {
      setSelected(await api<DraftSnapshot>(`/posts/${post.id}/draft-history/${id}`));
      setCompare(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not open snapshot");
    }
  }
  return (
    <div className="space-y-3 border-b border-border pb-5">
      <h3 className="text-sm font-medium">draft history</h3>
      <p className="text-xs text-muted-foreground">
        The latest 100 changed saves are kept. Named checkpoints stay until you delete them.
      </p>
      <form
        className="flex gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          await createCheckpoint(name);
          setName("");
          await load();
        }}
      >
        <Input
          aria-label="Checkpoint name"
          placeholder="name this checkpoint"
          maxLength={100}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Button size="sm" disabled={busy || uploads > 0 || !name.trim()}>
          save
        </Button>
      </form>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button variant="tertiary" size="sm" disabled={loading} onClick={() => void load()}>
        {loading ? "loading history…" : "load draft history"}
      </Button>
      {!loading && !items.length && !error && (
        <p className="text-sm text-muted-foreground">Your first save will appear here.</p>
      )}
      <ol className="space-y-2">
        {items.map((item) => (
          <li key={item.id} className="rounded-xl border border-border bg-card p-3">
            <Button variant="tertiary" size="sm" onClick={() => void preview(item.id)}>
              {item.name || item.title || "untitled draft"}
            </Button>
            <time className="block text-xs text-muted-foreground" dateTime={item.createdAt}>
              {new Date(item.createdAt).toLocaleString()}
            </time>
            {item.name && (
              <Button
                variant="tertiary"
                size="sm"
                disabled={busy}
                onClick={async () => {
                  if (!confirm("Delete this named checkpoint?")) return;
                  try {
                    await api(`/posts/${post.id}/draft-history/${item.id}`, { method: "DELETE" });
                    await load();
                  } catch (e) {
                    setError(e instanceof Error ? e.message : "Could not delete checkpoint");
                  }
                }}
              >
                delete checkpoint
              </Button>
            )}
          </li>
        ))}
      </ol>
      {cursor && (
        <Button variant="secondary" disabled={loading} onClick={() => void load(cursor)}>
          older snapshots
        </Button>
      )}
      <Dialog
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{selected?.name || "draft snapshot"}</DialogTitle>
          </DialogHeader>
          {selected?.snapshot && (
            <>
              <p className="text-sm text-muted-foreground">
                Restoring changes only your draft. Your current draft is saved first.
              </p>
              <div className="flex gap-2">
                <Button variant="secondary" onClick={() => setCompare(!compare)}>
                  {compare ? "preview" : "compare with current"}
                </Button>
                <Button
                  disabled={busy || uploads > 0}
                  onClick={() => {
                    restoreRevision(selected.id, true);
                    setSelected(null);
                  }}
                >
                  restore draft
                </Button>
              </div>
              {compare ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <h4>saved snapshot</h4>
                    <pre className="whitespace-pre-wrap text-sm">
                      {selected.snapshot.title +
                        "\n" +
                        selected.snapshot.subtitle +
                        "\n" +
                        documentText(selected.snapshot.content)}
                    </pre>
                  </div>
                  <div>
                    <h4>current draft</h4>
                    <pre className="whitespace-pre-wrap text-sm">
                      {snapshot.title +
                        "\n" +
                        snapshot.subtitle +
                        "\n" +
                        documentText(snapshot.content)}
                    </pre>
                  </div>
                </div>
              ) : (
                <>
                  <h2 className="font-serif text-2xl">{selected.snapshot.title}</h2>
                  <p>{selected.snapshot.subtitle}</p>
                  <RichDocument document={selected.snapshot.content} />
                </>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
