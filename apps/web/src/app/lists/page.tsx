"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import type { ReadingList } from "@jot/contracts";
import { api, send } from "@/lib/api";
import { Page, Private } from "@/components/shell";
import { NotchedCard } from "@/components/app";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
export default function Lists() {
  return (
    <Private>
      <Content />
    </Private>
  );
}
function Content() {
  const [items, setItems] = useState<ReadingList[]>([]),
    [name, setName] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(true);
  async function load() {
    setLoading(true);
    setError("");
    try {
      setItems((await api<{ items: ReadingList[] }>("/lists")).items);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void load();
  }, []);
  return (
    <Page>
      <div className="mx-auto max-w-3xl space-y-8">
        <h1 className="font-display text-3xl font-semibold tracking-tight">your reading lists.</h1>
        <Link
          href="/dashboard?tab=bookmarks"
          className="inline-flex text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          bookmarks
        </Link>
        <NotchedCard className="p-6">
          <form
            className="flex flex-col gap-3 sm:flex-row sm:items-center"
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setError("");
              try {
                await api("/lists", {
                  method: "POST",
                  body: send({ name, description: "", public: false }),
                });
                setName("");
                await load();
              } catch (e) {
                setError(String(e));
              } finally {
                setBusy(false);
              }
            }}
          >
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={100}
              required
              aria-label="New list name"
              placeholder="a name for your collection"
            />
            <Button disabled={busy}>create list</Button>
          </form>
        </NotchedCard>
        {loading && <p role="status">loading lists…</p>}
        {error && (
          <div
            role="alert"
            className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-card p-5 text-sm"
          >
            {error}
            <Button variant="secondary" size="sm" onClick={() => void load()}>
              retry
            </Button>
          </div>
        )}
        {!loading && !items.length && !error && <p>Create a list to organize your reading.</p>}
        {items.map((l) => (
          <NotchedCard key={l.id} className="space-y-3 p-6">
            <Link
              className="block text-xl font-medium text-foreground hover:text-primary"
              href={`/lists/${l.id}`}
            >
              {l.name}
            </Link>
            {l.description && (
              <p className="text-sm leading-6 text-muted-foreground">{l.description}</p>
            )}
            <p className="text-sm text-muted-foreground">
              {l.public ? "public" : "private"}
              {l.isDefault ? " · default reading list" : ""}
            </p>
          </NotchedCard>
        ))}
      </div>
    </Page>
  );
}
