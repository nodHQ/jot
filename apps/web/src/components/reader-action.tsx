"use client";
import { useEffect, useState } from "react";
import type { ReaderPreferences } from "@jot/contracts";
import { api, send } from "@/lib/api";
import { useSession } from "./providers";
import { Button } from "./ui/button";
export function ReaderAction({
  kind,
  target,
  label,
}: {
  kind: "author" | "topic" | "mute" | "hide";
  target: string;
  label: string;
}) {
  const { user } = useSession();
  const [active, setActive] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    if (user && kind !== "hide")
      void api<ReaderPreferences>("/me/reading")
        .then((p) => {
          if (alive)
            setActive(
              kind === "mute"
                ? p.muted.some((u) => u.id === target)
                : p.follows.some((f) => f.kind === kind && f.target === target),
            );
        })
        .catch(() => {});
    return () => {
      alive = false;
    };
  }, [user?.id, kind, target]);
  if (
    !user ||
    (kind === "author" && user.username === target) ||
    (kind === "mute" && user.id === target)
  )
    return null;
  return (
    <span>
      <Button
        variant="secondary"
        size="sm"
        disabled={busy}
        aria-pressed={active}
        onClick={async () => {
          setBusy(true);
          setError("");
          try {
            await api("/me/reading/actions", {
              method: "PUT",
              body: send({ kind, target, active: !active }),
            });
            setActive(!active);
          } catch (e) {
            setError(e instanceof Error ? e.message : "Could not update preference");
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy
          ? "saving…"
          : active
            ? kind === "hide"
              ? "undo hide"
              : kind === "mute"
                ? "unmute"
                : "following"
            : label}
      </Button>
      {error && (
        <span role="alert" className="block text-xs text-destructive">
          {error}
        </span>
      )}
    </span>
  );
}
