"use client";
import { useState } from "react";
import type { ReadingList } from "@jot/contracts";
import { api, send } from "@/lib/api";
import { Button } from "./ui/button";
import { useSession } from "./providers";
import Link from "next/link";
export function AddToList({ postId }: { postId: string }) {
  const { user } = useSession();
  const [lists, setLists] = useState<ReadingList[] | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState("");
  if (!user) return null;
  return (
    <div className="space-y-2">
      <Button
        variant="secondary"
        size="sm"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError("");
          try {
            setLists(
              (await api<{ items: ReadingList[] }>("/lists")).items.filter(
                (l) => l.userId === user.id,
              ),
            );
          } catch (e) {
            setError(String(e));
          } finally {
            setBusy(false);
          }
        }}
      >
        add to list
      </Button>
      {lists && (
        <div className="flex flex-wrap gap-2">
          {lists.map((l) => (
            <Button
              key={l.id}
              disabled={busy}
              variant="tertiary"
              size="sm"
              onClick={async () => {
                setBusy(true);
                setError("");
                try {
                  await api(`/lists/${l.id}/items`, {
                    method: "PUT",
                    body: send({ postId, note: "", position: 0 }),
                  });
                  setNotice(`Saved to ${l.name}`);
                  setLists(null);
                } catch (e) {
                  setError(String(e));
                } finally {
                  setBusy(false);
                }
              }}
            >
              {l.name}
            </Button>
          ))}
          <Link className="underline" href="/lists">
            create or manage lists
          </Link>
        </div>
      )}
      {notice && (
        <p role="status" className="text-sm">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
