"use client";
import { Highlights } from "@/components/highlights";
import { useEffect, useState } from "react";
import Link from "next/link";
import type { ReaderPreferences } from "@jot/contracts";
import { api, send } from "@/lib/api";
import { Private, Page } from "@/components/shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NotchedCard } from "@/components/app";
import { PostCard } from "@/components/post-card";
import { usePostCollection } from "@/hooks/use-post-collection";
export default function Reading() {
  return (
    <Private>
      <Content />
    </Private>
  );
}
function Content() {
  const [prefs, setPrefs] = useState<ReaderPreferences | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [topic, setTopic] = useState("");
  const [generation, setGeneration] = useState(0);
  async function load() {
    try {
      setPrefs(await api<ReaderPreferences>("/me/reading"));
    } catch (e) {
      setError(String(e));
    }
  }
  useEffect(() => {
    void load();
  }, []);
  async function change(path: string, method: string, body?: unknown) {
    setBusy(true);
    setError("");
    try {
      await api(path, { method, body: body === undefined ? undefined : send(body) });
      await load();
      setGeneration((n) => n + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save preferences");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Page>
      <div className="mx-auto max-w-3xl space-y-6">
        <h1 className="font-display text-3xl font-semibold">your reading.</h1>
        <Link href="/discover" className="text-primary underline">
          back to discover
        </Link>
        {error && (
          <p role="alert" className="text-destructive">
            {error}
            <Button variant="secondary" className="ml-3" onClick={() => void load()}>
              retry
            </Button>
          </p>
        )}
        {!prefs && !error && <p role="status">loading preferences…</p>}
        {prefs && (
          <>
            <NotchedCard className="space-y-4 p-6">
              <h2 className="text-xl">reading history</h2>
              <p className="text-sm text-muted-foreground">
                History is off until you enable it. Pausing keeps existing entries; clearing removes
                them. Only public articles are recorded.
              </p>
              <label className="flex gap-3">
                <input
                  type="checkbox"
                  checked={prefs.historyEnabled}
                  disabled={busy}
                  onChange={(e) =>
                    void change("/me/reading", "PUT", { historyEnabled: e.target.checked })
                  }
                />
                save reading history across devices
              </label>
              <Button
                variant="secondary"
                disabled={busy}
                onClick={() => void change("/me/history", "DELETE")}
              >
                clear reading history
              </Button>
            </NotchedCard>
            <NotchedCard className="space-y-4 p-6">
              <h2 className="text-xl">topics and authors</h2>
              <form
                className="flex flex-col gap-3 sm:flex-row"
                onSubmit={(e) => {
                  e.preventDefault();
                  void change("/me/reading/actions", "PUT", {
                    kind: "topic",
                    target: topic.trim(),
                    active: true,
                  });
                  setTopic("");
                }}
              >
                <Input
                  aria-label="Topic to follow"
                  placeholder="e.g. programming"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  pattern="[a-z0-9-]{1,24}"
                  required
                />
                <Button disabled={busy}>follow topic</Button>
              </form>
              {prefs.follows.length === 0 && (
                <p>No follows yet. Choose a topic or follow an author on their profile.</p>
              )}
              {prefs.follows.map((f) => (
                <div key={f.kind + f.target} className="flex items-center justify-between">
                  <Link href={f.kind === "author" ? `/@${f.target}` : `/discover?tag=${f.target}`}>
                    {f.kind === "topic" ? "#" : "@"}
                    {f.target}
                  </Link>
                  <Button
                    variant="tertiary"
                    disabled={busy}
                    onClick={() =>
                      void change("/me/reading/actions", "PUT", { ...f, active: false })
                    }
                  >
                    unfollow
                  </Button>
                </div>
              ))}
            </NotchedCard>
            <NotchedCard className="space-y-4 p-6">
              <h2 className="text-xl">muted authors</h2>
              {!prefs.muted.length && <p>No muted authors.</p>}
              {prefs.muted.map((u) => (
                <div key={u.id} className="flex items-center justify-between">
                  <span>{u.name}</span>
                  <Button
                    variant="tertiary"
                    disabled={busy}
                    onClick={() =>
                      void change("/me/reading/actions", "PUT", {
                        kind: "mute",
                        target: u.id,
                        active: false,
                      })
                    }
                  >
                    unmute
                  </Button>
                </div>
              ))}
            </NotchedCard>
            <Highlights />
            <History key={generation} />
          </>
        )}
      </div>
    </Page>
  );
}
function History() {
  const { items, loading, error, hasMore, loadMore } = usePostCollection("scope=history", 20);
  return (
    <section className="space-y-4">
      <h2 className="text-xl">recently read</h2>
      {loading && <p role="status">loading history…</p>}
      {error && <p role="alert">{error}</p>}
      {!loading && !items.length && !error && <p>No reading history saved.</p>}
      {items.map((p) => (
        <PostCard key={p.id} post={p} />
      ))}
      {(hasMore || error) && (
        <Button disabled={loading} onClick={loadMore}>
          {error ? "retry" : "load more"}
        </Button>
      )}
    </section>
  );
}
