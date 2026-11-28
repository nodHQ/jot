"use client";
import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReadingListDetail, Comment } from "@jot/contracts";
import { api, send } from "@/lib/api";
import { Page } from "@/components/shell";
import { useSession } from "@/components/providers";
import { PostCard } from "@/components/post-card";
import { NotchedCard } from "@/components/app";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
export default function ListPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params),
    { user } = useSession(),
    router = useRouter();
  const [data, setData] = useState<ReadingListDetail | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [responses, setResponses] = useState<Comment[]>([]),
    [body, setBody] = useState("");
  async function load() {
    setError("");
    try {
      const next = await api<ReadingListDetail>(`/lists/${id}`);
      setData(next);
      if (next.list.public)
        setResponses((await api<{ items: Comment[] }>(`/lists/${id}/responses`)).items);
    } catch (e) {
      setError(String(e));
    }
  }
  useEffect(() => {
    void load();
  }, [id, user?.id]);
  async function change(path: string, method: string, input?: unknown) {
    setBusy(true);
    setError("");
    try {
      await api(`/lists/${id}${path}`, {
        method,
        body: input === undefined ? undefined : send(input),
      });
      await load();
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }
  const owned = user?.id === data?.list.userId;
  return (
    <Page>
      <div className="mx-auto max-w-3xl space-y-6">
        <Link href="/lists" className="underline">
          your lists
        </Link>
        {error && (
          <p role="alert">
            {error}
            <Button onClick={() => void load()}>retry</Button>
          </p>
        )}
        {!data && !error && <p role="status">loading list…</p>}
        {data && (
          <>
            <NotchedCard className="space-y-4 p-6">
              <h1 className="font-display text-3xl">{data.list.name}</h1>
              <p>{data.list.description}</p>
              <p className="text-sm text-muted-foreground">
                {data.list.public ? "public collection" : "private collection"}
              </p>
              {owned ? (
                <form
                  className="space-y-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void change("", "PUT", {
                      name: data.list.name,
                      description: data.list.description,
                      public: data.list.public,
                    });
                  }}
                >
                  <Input
                    aria-label="List name"
                    maxLength={100}
                    required
                    value={data.list.name}
                    onChange={(e) =>
                      setData({ ...data, list: { ...data.list, name: e.target.value } })
                    }
                  />
                  <Textarea
                    aria-label="List description"
                    maxLength={1000}
                    value={data.list.description}
                    onChange={(e) =>
                      setData({ ...data, list: { ...data.list, description: e.target.value } })
                    }
                  />
                  <label className="flex gap-2">
                    <input
                      type="checkbox"
                      checked={data.list.public}
                      disabled={data.list.isDefault}
                      onChange={(e) =>
                        setData({ ...data, list: { ...data.list, public: e.target.checked } })
                      }
                    />
                    make this list public
                  </label>
                  <Button disabled={busy}>save list settings</Button>
                  {!data.list.isDefault && (
                    <Button
                      type="button"
                      variant="tertiary"
                      disabled={busy}
                      onClick={async () => {
                        if (!confirm("Delete this list? Articles will remain published.")) return;
                        setBusy(true);
                        try {
                          await api(`/lists/${id}`, { method: "DELETE" });
                          router.push("/lists");
                        } catch (e) {
                          setError(String(e));
                          setBusy(false);
                        }
                      }}
                    >
                      delete list
                    </Button>
                  )}
                </form>
              ) : (
                user &&
                data.list.public && (
                  <div className="flex gap-2">
                    <Button disabled={busy} onClick={() => void change("/saved", "PUT")}>
                      save list
                    </Button>
                    <Button
                      variant="tertiary"
                      disabled={busy}
                      onClick={() => void change("/saved", "DELETE")}
                    >
                      unsave list
                    </Button>
                  </div>
                )
              )}
              {data.list.public && (
                <Button
                  variant="secondary"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(location.href);
                    } catch {
                      setError("Could not copy the link. Copy it from your address bar.");
                    }
                  }}
                >
                  copy share link
                </Button>
              )}
            </NotchedCard>
            {!data.posts.length && (
              <p>No available pages in this list. Add pages using “add to list” on an article.</p>
            )}
            {data.posts.map((p, index) => (
              <section key={p.id} className="space-y-2">
                {data.notes[p.id] && (
                  <p className="rounded-xl bg-secondary p-3">{data.notes[p.id]}</p>
                )}
                <PostCard post={p} />
                {owned && (
                  <form
                    className="flex flex-wrap gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const form = new FormData(e.currentTarget);
                      void change("/items", "PUT", {
                        postId: p.id,
                        note: form.get("note"),
                        position: Number(form.get("position")),
                      });
                    }}
                  >
                    <Input
                      name="note"
                      aria-label={`Note for ${p.title}`}
                      maxLength={2000}
                      defaultValue={data.notes[p.id]}
                      placeholder="add a note"
                    />
                    <Input
                      className="w-24"
                      type="number"
                      name="position"
                      min={0}
                      max={100000}
                      defaultValue={index}
                      aria-label={`Position for ${p.title}`}
                    />
                    <Button disabled={busy} variant="secondary">
                      save note and position
                    </Button>
                    <Button
                      disabled={busy}
                      type="button"
                      variant="tertiary"
                      onClick={() => void change("/items", "DELETE", { postId: p.id })}
                    >
                      remove
                    </Button>
                  </form>
                )}
              </section>
            ))}
            {data.list.public && (
              <NotchedCard className="space-y-4 p-6">
                <h2 className="text-xl">responses</h2>
                {user ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void change("/responses", "POST", { body }).then(() => setBody(""));
                    }}
                  >
                    <Textarea
                      aria-label="Your response"
                      maxLength={4000}
                      required
                      value={body}
                      onChange={(e) => setBody(e.target.value)}
                    />
                    <Button disabled={busy}>respond</Button>
                  </form>
                ) : (
                  <Link href="/login">sign in to respond</Link>
                )}
                {responses.map((c) => (
                  <div key={c.id}>
                    <Link href={`/@${c.author.username}`}>{c.author.name}</Link>
                    <p className="whitespace-pre-wrap">{c.body}</p>
                  </div>
                ))}
              </NotchedCard>
            )}
          </>
        )}
      </div>
    </Page>
  );
}
